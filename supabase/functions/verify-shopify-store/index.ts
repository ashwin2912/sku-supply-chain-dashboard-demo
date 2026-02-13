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
    const { shopDomain } = await req.json();

    if (!shopDomain) {
      return new Response(
        JSON.stringify({ error: 'Shop domain is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is authenticated
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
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
      return new Response(
        JSON.stringify({ error: 'Invalid user session' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Clean up shop domain
    let cleanShopDomain = shopDomain.trim().toLowerCase();
    if (!cleanShopDomain.includes('.myshopify.com')) {
      cleanShopDomain = `${cleanShopDomain}.myshopify.com`;
    }
    cleanShopDomain = cleanShopDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Verify we can access this store using global credentials
    const shopifyAccessToken = Deno.env.get('SHOPIFY_ADMIN_ACCESS_TOKEN');
    const configuredStoreDomain = Deno.env.get('SHOPIFY_STORE_DOMAIN');

    if (!shopifyAccessToken) {
      return new Response(
        JSON.stringify({ error: 'Shopify not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Test API call to verify access
    console.log(`Verifying access to store: ${cleanShopDomain}`);
    
    const testResponse = await fetch(`https://${cleanShopDomain}/admin/api/2024-10/shop.json`, {
      method: 'GET',
      headers: {
        'X-Shopify-Access-Token': shopifyAccessToken,
        'Content-Type': 'application/json',
      },
    });

    if (!testResponse.ok) {
      const errorText = await testResponse.text();
      console.error(`Store verification failed for ${cleanShopDomain}:`, testResponse.status, errorText);
      return new Response(
        JSON.stringify({ 
          error: 'Cannot access this store. Make sure the app is installed and the store domain is correct.',
          details: `Status: ${testResponse.status}`
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const shopData = await testResponse.json();
    console.log(`Store verified: ${shopData.shop?.name || cleanShopDomain}`);

    // Update the profile with the verified store domain
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    const { error: updateError } = await adminSupabase
      .from('profiles')
      .update({ shopify_domain: cleanShopDomain })
      .eq('user_id', user.id);

    if (updateError) {
      console.error('Failed to update profile:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to save store connection' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Successfully connected store ${cleanShopDomain} for user ${user.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        shopDomain: cleanShopDomain,
        shopName: shopData.shop?.name || cleanShopDomain,
        message: 'Store connected successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in verify-shopify-store:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
