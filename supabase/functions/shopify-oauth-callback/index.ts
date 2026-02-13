import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const shop = url.searchParams.get('shop');
    const state = url.searchParams.get('state');

    console.log(`OAuth callback received for shop: ${shop}`);

    if (!code || !shop || !state) {
      console.error('Missing required OAuth parameters');
      return new Response(
        `<html><body><h1>Error</h1><p>Missing required parameters. Please try again.</p></body></html>`,
        { status: 400, headers: { 'Content-Type': 'text/html' } }
      );
    }

    // Decode and verify state
    let stateData;
    try {
      stateData = JSON.parse(atob(state));
    } catch (e) {
      console.error('Invalid state parameter');
      return new Response(
        `<html><body><h1>Error</h1><p>Invalid state parameter.</p></body></html>`,
        { status: 400, headers: { 'Content-Type': 'text/html' } }
      );
    }

    const { userId } = stateData;
    if (!userId) {
      console.error('No user ID in state');
      return new Response(
        `<html><body><h1>Error</h1><p>Invalid session state.</p></body></html>`,
        { status: 400, headers: { 'Content-Type': 'text/html' } }
      );
    }

    const clientId = Deno.env.get('SHOPIFY_CLIENT_ID');
    const clientSecret = Deno.env.get('SHOPIFY_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      console.error('Missing Shopify app credentials');
      return new Response(
        `<html><body><h1>Error</h1><p>Shopify app not configured properly.</p></body></html>`,
        { status: 500, headers: { 'Content-Type': 'text/html' } }
      );
    }

    // Exchange code for access token
    console.log(`Exchanging code for access token for shop: ${shop}`);
    const tokenResponse = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: code
      })
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange failed:', errorText);
      return new Response(
        `<html><body><h1>Error</h1><p>Failed to get access token from Shopify.</p></body></html>`,
        { status: 500, headers: { 'Content-Type': 'text/html' } }
      );
    }

    const tokenData = await tokenResponse.json();
    const { access_token, scope } = tokenData;

    if (!access_token) {
      console.error('No access token in response');
      return new Response(
        `<html><body><h1>Error</h1><p>No access token received.</p></body></html>`,
        { status: 500, headers: { 'Content-Type': 'text/html' } }
      );
    }

    console.log(`Successfully obtained access token for shop: ${shop}, scope: ${scope}`);

    // Store the token using service role (since callback has no user session)
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Upsert the token
    const { error: upsertError } = await supabase
      .from('supplier_shopify_tokens')
      .upsert({
        user_id: userId,
        shop_domain: shop,
        access_token: access_token,
        scope: scope,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (upsertError) {
      console.error('Failed to store token:', upsertError);
      return new Response(
        `<html><body><h1>Error</h1><p>Failed to save connection: ${upsertError.message}</p></body></html>`,
        { status: 500, headers: { 'Content-Type': 'text/html' } }
      );
    }

    // Also update the profile's shopify_domain
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ shopify_domain: shop })
      .eq('user_id', userId);

    if (profileError) {
      console.warn('Failed to update profile shopify_domain:', profileError);
    }

    console.log(`Successfully stored token for user ${userId}, shop ${shop}`);

    // Register Webhooks
    const topics = ['orders/create', 'orders/updated', 'app/uninstalled'];
    const webhookUrl = `${supabaseUrl}/functions/v1/shopify-webhook`;

    console.log(`Registering webhooks for shop: ${shop}`);

    for (const topic of topics) {
      try {
        const webhookResponse = await fetch(`https://${shop}/admin/api/2024-01/webhooks.json`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': access_token
          },
          body: JSON.stringify({
            webhook: {
              topic: topic,
              address: webhookUrl,
              format: 'json'
            }
          })
        });

        if (!webhookResponse.ok) {
          const errorText = await webhookResponse.text();
          console.error(`Failed to register webhook ${topic}:`, errorText);
          // We don't block the flow, triggers "info" rather than error to user
        } else {
          console.log(`Successfully registered webhook: ${topic}`);
        }
      } catch (webhookError) {
        console.error(`Error registering webhook ${topic}:`, webhookError);
      }
    }

    const { appOrigin } = stateData;
    const redirectUrl = `${appOrigin || 'http://localhost:5173'}/supplier-profile?shopify_connected=true`;

    return new Response(null, {
      status: 302,
      headers: { 'Location': redirectUrl }
    });

  } catch (error) {
    console.error('Error in shopify-oauth-callback:', error);
    return new Response(
      `<html><body><h1>Error</h1><p>An unexpected error occurred: ${error.message}</p></body></html>`,
      { status: 500, headers: { 'Content-Type': 'text/html' } }
    );
  }
});
