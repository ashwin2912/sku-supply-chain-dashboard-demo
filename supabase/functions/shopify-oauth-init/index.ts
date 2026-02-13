import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { shopDomain, redirectUri, appOrigin } = await req.json();

    if (!shopDomain) {
      return new Response(
        JSON.stringify({ error: 'Shop domain is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is authenticated
    const authHeader = req.headers.get('Authorization');
    console.log('Incoming Authorization header present:', !!authHeader);

    if (!authHeader) {
      console.error('Missing Authorization header');
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      const errorMsg = userError?.message || 'No user found in session';
      console.error('User verification failed:', errorMsg);
      return new Response(
        JSON.stringify({
          error: 'Invalid user session',
          details: errorMsg,
          hint: 'Try logging out and logging back in'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    console.log('User verified:', user.id);

    const clientId = Deno.env.get('SHOPIFY_CLIENT_ID');
    if (!clientId) {
      console.error('Missing SHOPIFY_CLIENT_ID');
      return new Response(
        JSON.stringify({ error: 'Shopify app not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Clean up shop domain
    let cleanShopDomain = shopDomain.trim().toLowerCase();
    if (!cleanShopDomain.includes('.myshopify.com')) {
      cleanShopDomain = `${cleanShopDomain}.myshopify.com`;
    }
    cleanShopDomain = cleanShopDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Generate state parameter (include user_id for verification in callback)
    const state = btoa(JSON.stringify({
      userId: user.id,
      timestamp: Date.now(),
      nonce: crypto.randomUUID(),
      appOrigin: appOrigin || 'http://localhost:5173' // Fallback for local dev
    }));

    // Required scopes for fulfillment tracking
    const scopes = [
      'read_orders',
      'write_orders',
      'read_fulfillments',
      'write_fulfillments'
    ].join(',');

    const redirect_uri = redirectUri || `${supabaseUrl}/functions/v1/shopify-oauth-callback`;

    // Build OAuth URL
    const oauthUrl = new URL(`https://${cleanShopDomain}/admin/oauth/authorize`);
    oauthUrl.searchParams.set('client_id', clientId);
    oauthUrl.searchParams.set('scope', scopes);
    oauthUrl.searchParams.set('redirect_uri', redirect_uri);
    oauthUrl.searchParams.set('state', state);

    console.log(`Initiating OAuth:
      Shop: ${cleanShopDomain}
      Client ID: ${clientId}
      Redirect URI: ${redirect_uri}
    `);

    return new Response(
      JSON.stringify({
        authUrl: oauthUrl.toString(),
        state: state,
        shopDomain: cleanShopDomain
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in shopify-oauth-init:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
