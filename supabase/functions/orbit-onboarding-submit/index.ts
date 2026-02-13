/// <reference lib="deno.ns" />

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type OrbitSubmitResponse = { id: string; message?: string };

function truncateForLogs(input: string, max = 4000) {
  if (!input) return input;
  if (input.length <= max) return input;
  return `${input.slice(0, max)}\n... (truncated, total ${input.length} chars)`;
}

function base64UrlEncode(input: ArrayBuffer | Uint8Array | string) {
  const bytes =
    typeof input === "string"
      ? new TextEncoder().encode(input)
      : input instanceof Uint8Array
        ? input
        : new Uint8Array(input);

  let str = "";
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem: string) {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return bytes.buffer;
}

async function signJwtRs256(
  privateKeyPem: string,
  payload: Record<string, unknown>,
) {
  const header = { alg: "RS256", typ: "JWT" };
  const data = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(privateKeyPem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    { name: "RSASSA-PKCS1-v1_5" },
    key,
    new TextEncoder().encode(data),
  );

  return `${data}.${base64UrlEncode(signature)}`;
}

async function getGoogleAccessToken(serviceAccountJson: string) {
  const sa = JSON.parse(serviceAccountJson);
  const tokenUri: string =
    sa.token_uri || "https://oauth2.googleapis.com/token";
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600;

  const assertion = await signJwtRs256(sa.private_key, {
    iss: sa.client_email,
    sub: sa.client_email,
    aud: tokenUri,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    iat,
    exp,
  });

  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  });

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const json = await res.json();
  if (!res.ok) {
    console.error("Failed to fetch access token", { status: res.status, json });
    throw new Error("Failed to authenticate with Google (access token)");
  }

  return {
    accessToken: json.access_token as string,
    clientEmail: sa.client_email as string,
  };
}

async function getGoogleIdToken(opts: {
  serviceAccountJson: string;
  audience: string;
}) {
  const { accessToken, clientEmail } = await getGoogleAccessToken(
    opts.serviceAccountJson,
  );

  const url = `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(clientEmail)}:generateIdToken`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ audience: opts.audience, includeEmail: true }),
  });

  const json = await res.json();
  if (!res.ok) {
    console.error("Failed to fetch id token", { status: res.status, json });
    throw new Error("Failed to authenticate with Google (id token)");
  }
  return json.token as string;
}

function requiredEnv(name: string) {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = requiredEnv("SUPABASE_URL");
    const supabaseAnonKey = requiredEnv("SUPABASE_ANON_KEY");
    const supabaseServiceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");

    const orbitBaseUrl = (Deno.env.get("ORBIT_BASE_URL") || "").replace(
      /\/+$/g,
      "",
    );
    const serviceAccountJson = requiredEnv("ORBIT_SERVICE_ACCOUNT_JSON");
    if (!orbitBaseUrl) throw new Error("Missing env var: ORBIT_BASE_URL");

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } =
      await authClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      console.error("Auth claims error", claimsError);
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub;

    const payload = await req.json();
    // Minimal validation: ensure required top-level keys exist
    const requiredKeys = [
      "company_details",
      "business_address",
      "ownership_disclosures",
      "product_categories",
      "manufacturing_location",
      "us_sales_channels",
    ];
    for (const k of requiredKeys) {
      if (!(k in payload)) {
        return new Response(
          JSON.stringify({ error: `Missing required field: ${k}` }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
    }

    console.log("orbit-onboarding-submit: generating id token", { userId });
    let idToken: string;
    try {
      idToken = await getGoogleIdToken({
        serviceAccountJson,
        audience: orbitBaseUrl,
      });
    } catch (e) {
      console.error("orbit-onboarding-submit: id token generation failed", e);
      return new Response(
        JSON.stringify({
          error: "Failed to authenticate with Google (id token)",
          code: "GOOGLE_ID_TOKEN_FAILED",
          hint: "Check GCP IAM: enable IAM Service Account Credentials API and grant roles/iam.serviceAccountTokenCreator",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log("orbit-onboarding-submit: calling Orbit submit", {
      userId,
      orbitBaseUrl,
    });
    const orbitRes = await fetch(`${orbitBaseUrl}/api/onboarding/submit`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const contentType = orbitRes.headers.get("content-type") || "";
    const orbitRequestId =
      orbitRes.headers.get("x-request-id") ||
      orbitRes.headers.get("x-cloud-trace-context") ||
      orbitRes.headers.get("traceparent") ||
      null;

    // Always read body as text first so we don't lose non-JSON error payloads
    const orbitRaw = await orbitRes.text().catch(() => "");
    const orbitRawTruncated = truncateForLogs(orbitRaw);

    let orbitJson: OrbitSubmitResponse | Record<string, unknown> | null = null;
    if (orbitRaw && contentType.includes("application/json")) {
      try {
        orbitJson = JSON.parse(orbitRaw);
      } catch {
        orbitJson = null;
      }
    }

    if (!orbitRes.ok || !(orbitJson as any)?.id) {
      console.error("orbit-onboarding-submit: Orbit error", {
        status: orbitRes.status,
        contentType,
        orbitRequestId,
        bodyPreview: orbitRawTruncated,
      });
      return new Response(
        JSON.stringify({
          error: "Orbit onboarding submit failed",
          status: orbitRes.status,
          contentType,
          orbitRequestId,
          // Keep payload small but actionable
          body: orbitRawTruncated,
          details: orbitJson,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // At this point we have a success response and a brand id
    const orbitSuccess = orbitJson as OrbitSubmitResponse;

    const brandName = payload?.company_details?.brand_name;
    const { error: upsertError } = await adminClient.from("profiles").upsert(
      {
        user_id: userId,
        company_name: typeof brandName === "string" ? brandName : null,
        onboarding_complete: true,
        orbit_brand_id: orbitSuccess.id,
      },
      { onConflict: "user_id" },
    );

    if (upsertError) {
      console.error(
        "orbit-onboarding-submit: failed to update profiles",
        upsertError,
      );
      // Still return Orbit success; profile sync can be retried.
    }

    // Save comprehensive brand details to brand_details table
    const { error: brandDetailsError } = await adminClient
      .from("brand_details")
      .upsert(
        {
          user_id: userId,
          // Company Details (Step 1)
          brand_name: payload.company_details?.brand_name || null,
          what_they_sell: payload.company_details?.what_they_sell || null,
          country_founded: payload.company_details?.country_founded || null,
          brand_status: payload.company_details?.brand_status || null,
          current_sales: payload.company_details?.current_sales || null,
          us_entry_timeline: payload.company_details?.us_entry_timeline || null,
          // Business Address (Step 2)
          street_address: payload.business_address?.street_address || null,
          city: payload.business_address?.city || null,
          state_province: payload.business_address?.state_province || null,
          postal_code: payload.business_address?.postal_code || null,
          address_country: payload.business_address?.country || null,
          // Ownership Information (Step 3)
          legal_entity_name:
            payload.ownership_disclosures?.legal_entity_name || null,
          entity_type: payload.ownership_disclosures?.entity_type || null,
          primary_owner_name: payload.ownership_disclosures?.owner_name || null,
          owner_title: payload.ownership_disclosures?.owner_title || null,
          ownership_percentage:
            payload.ownership_disclosures?.ownership_percentage || null,
          disclosures: payload.ownership_disclosures?.any_disclosures || null,
          // Product Categories (Step 4)
          product_categories: payload.product_categories?.categories || [],
          specific_products:
            payload.product_categories?.products_for_us || null,
          // Manufacturing Information (Step 5)
          manufacturing_countries:
            payload.manufacturing_location?.manufacturing_countries || [],
          has_us_manufacturing:
            payload.manufacturing_location?.has_us_manufacturing || false,
          manufacturing_details:
            payload.manufacturing_location?.manufacturing_details || null,
          // Sales Channels (Step 6)
          target_sales_channels:
            payload.us_sales_channels?.target_channels || [],
          target_geographies:
            payload.us_sales_channels?.target_geographies || [],
          target_customers: payload.us_sales_channels?.target_customers || null,
          target_volume: payload.us_sales_channels?.target_volume || null,
          additional_info: payload.us_sales_channels?.additional_info || null,
        },
        { onConflict: "user_id" },
      );

    if (brandDetailsError) {
      console.error(
        "orbit-onboarding-submit: failed to save brand details",
        brandDetailsError,
      );
      // Still return Orbit success; brand details sync can be retried.
    } else {
      console.log("orbit-onboarding-submit: brand details saved", { userId });
    }

    // Auto-assign all warehouses to the supplier with 500 sq ft allocation each
    const DEFAULT_STORAGE_ALLOCATION = 500;

    const { data: warehouses, error: warehousesError } = await adminClient
      .from("warehouses")
      .select("id");

    if (warehousesError) {
      console.error(
        "orbit-onboarding-submit: failed to fetch warehouses",
        warehousesError,
      );
    } else if (warehouses && warehouses.length > 0) {
      const warehouseAssignments = warehouses.map((w) => ({
        user_id: userId,
        warehouse_id: w.id,
        allocated_storage_sqft: DEFAULT_STORAGE_ALLOCATION,
      }));

      const { error: assignError } = await adminClient
        .from("supplier_warehouses")
        .upsert(warehouseAssignments, { onConflict: "user_id,warehouse_id" });

      if (assignError) {
        console.error(
          "orbit-onboarding-submit: failed to assign warehouses",
          assignError,
        );
      } else {
        console.log("orbit-onboarding-submit: assigned warehouses", {
          userId,
          warehouseCount: warehouses.length,
          allocationPerWarehouse: DEFAULT_STORAGE_ALLOCATION,
        });
      }
    }

    return new Response(
      JSON.stringify({
        id: orbitSuccess.id,
        message: orbitSuccess.message || "Onboarding completed",
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (e) {
    console.error("orbit-onboarding-submit: unhandled", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
