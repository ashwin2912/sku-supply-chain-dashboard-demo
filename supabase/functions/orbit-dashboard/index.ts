/// <reference lib="deno.ns" />

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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
  const b64 = pem.replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return bytes.buffer;
}

async function signJwtRs256(privateKeyPem: string, payload: Record<string, unknown>) {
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
  const tokenUri: string = sa.token_uri || "https://oauth2.googleapis.com/token";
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

  return { accessToken: json.access_token as string, clientEmail: sa.client_email as string };
}

async function getGoogleIdToken(opts: { serviceAccountJson: string; audience: string }) {
  const { accessToken, clientEmail } = await getGoogleAccessToken(opts.serviceAccountJson);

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

    const orbitBaseUrl = (Deno.env.get("ORBIT_BASE_URL") || "").replace(/\/+$/g, "");
    const serviceAccountJson = requiredEnv("ORBIT_SERVICE_ACCOUNT_JSON");
    if (!orbitBaseUrl) throw new Error("Missing env var: ORBIT_BASE_URL");

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      console.error("Auth claims error", claimsError);
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub;

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("orbit_brand_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileError) {
      console.error("orbit-dashboard: failed to read profile", profileError);
      throw new Error("Failed to load profile");
    }
    const brandId = profile?.orbit_brand_id;
    if (!brandId) {
      return new Response(JSON.stringify({ error: "Missing orbit_brand_id. Complete onboarding first." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("orbit-dashboard: generating id token", { userId, brandId });
    const idToken = await getGoogleIdToken({ serviceAccountJson, audience: orbitBaseUrl });

    const headers = { Authorization: `Bearer ${idToken}` };

    console.log("orbit-dashboard: fetching Orbit summaries", { brandId });
    const [marketRes, complianceRes] = await Promise.all([
      fetch(`${orbitBaseUrl}/api/insights/${brandId}/market-intelligence/summary`, { headers }),
      fetch(`${orbitBaseUrl}/api/insights/${brandId}/compliance/summary`, { headers }),
    ]);

    // Capture raw responses for better error diagnostics
    const marketRaw = await marketRes.text().catch(() => "");
    const complianceRaw = await complianceRes.text().catch(() => "");

    const marketContentType = marketRes.headers.get("content-type") || "";
    const complianceContentType = complianceRes.headers.get("content-type") || "";
    const marketRequestId = marketRes.headers.get("x-request-id") || marketRes.headers.get("x-cloud-trace-context") || null;
    const complianceRequestId = complianceRes.headers.get("x-request-id") || complianceRes.headers.get("x-cloud-trace-context") || null;

    let market = null;
    let compliance = null;

    if (marketRaw && marketContentType.includes("application/json")) {
      try { market = JSON.parse(marketRaw); } catch { market = null; }
    }
    if (complianceRaw && complianceContentType.includes("application/json")) {
      try { compliance = JSON.parse(complianceRaw); } catch { compliance = null; }
    }

    if (!marketRes.ok) {
      console.error("orbit-dashboard: market API error", {
        status: marketRes.status,
        contentType: marketContentType,
        requestId: marketRequestId,
        bodyPreview: truncateForLogs(marketRaw),
      });
    }
    if (!complianceRes.ok) {
      console.error("orbit-dashboard: compliance API error", {
        status: complianceRes.status,
        contentType: complianceContentType,
        requestId: complianceRequestId,
        bodyPreview: truncateForLogs(complianceRaw),
      });
    }

    return new Response(
      JSON.stringify({
        brandId,
        market: marketRes.ok ? market : null,
        compliance: complianceRes.ok ? compliance : null,
        errors: {
          market: marketRes.ok ? null : { status: marketRes.status, requestId: marketRequestId, body: truncateForLogs(marketRaw, 500) },
          compliance: complianceRes.ok ? null : { status: complianceRes.status, requestId: complianceRequestId, body: truncateForLogs(complianceRaw, 500) },
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (e) {
    console.error("orbit-dashboard: unhandled", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
