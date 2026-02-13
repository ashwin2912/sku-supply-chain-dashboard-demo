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
    const { fulfillmentId, trackingCompany, trackingNumber, trackingUrl, notifyCustomer, supplierId, shopDomain } = await req.json();

    // Validate required fields
    if (!fulfillmentId) {
      return new Response(
        JSON.stringify({ error: 'Fulfillment ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!trackingNumber) {
      return new Response(
        JSON.stringify({ error: 'Tracking number is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let shopifyAccessToken: string | null = null;
    let shopifyStoreDomain: string | null = null;

    // If supplierId is provided, look up their OAuth token
    if (supplierId) {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, serviceRoleKey);

      const { data: tokenData, error: tokenError } = await supabase
        .from('supplier_shopify_tokens')
        .select('access_token, shop_domain')
        .eq('user_id', supplierId)
        .single();

      if (tokenError || !tokenData) {
        console.error('Failed to find supplier token:', tokenError);
        return new Response(
          JSON.stringify({ error: 'Supplier has not connected their Shopify store' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      shopifyAccessToken = tokenData.access_token;
      shopifyStoreDomain = tokenData.shop_domain;
      console.log(`Using OAuth token for supplier ${supplierId}, shop: ${shopifyStoreDomain}`);
    } else if (shopDomain) {
      // Look up token by shop domain
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, serviceRoleKey);

      const { data: tokenData, error: tokenError } = await supabase
        .from('supplier_shopify_tokens')
        .select('access_token, shop_domain')
        .eq('shop_domain', shopDomain)
        .single();

      if (tokenError || !tokenData) {
        console.error('Failed to find token for shop domain:', tokenError);
        return new Response(
          JSON.stringify({ error: 'No supplier connected for this shop domain' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      shopifyAccessToken = tokenData.access_token;
      shopifyStoreDomain = tokenData.shop_domain;
      console.log(`Using OAuth token for shop: ${shopifyStoreDomain}`);
    } else {
      // Fallback to global credentials (legacy support)
      shopifyAccessToken = Deno.env.get('SHOPIFY_ADMIN_ACCESS_TOKEN') || null;
      shopifyStoreDomain = Deno.env.get('SHOPIFY_STORE_DOMAIN') || null;
      console.log('Using global Shopify credentials (fallback)');
    }

    if (!shopifyAccessToken || !shopifyStoreDomain) {
      console.error('Missing Shopify credentials');
      return new Response(
        JSON.stringify({ error: 'Shopify credentials not configured. Please connect your Shopify store.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Format fulfillment ID to include the GID prefix if not present
    let formattedFulfillmentId = fulfillmentId;
    if (!fulfillmentId.startsWith('gid://')) {
      formattedFulfillmentId = `gid://shopify/Fulfillment/${fulfillmentId}`;
    }

    console.log(`Updating tracking for fulfillment: ${formattedFulfillmentId}`);
    console.log(`Tracking info: ${trackingCompany}, ${trackingNumber}, ${trackingUrl}`);

    // GraphQL mutation to update tracking info
    const mutation = `
      mutation fulfillmentTrackingInfoUpdate(
        $fulfillmentId: ID!,
        $trackingInfoInput: FulfillmentTrackingInput!,
        $notifyCustomer: Boolean
      ) {
        fulfillmentTrackingInfoUpdate(
          fulfillmentId: $fulfillmentId,
          trackingInfoInput: $trackingInfoInput,
          notifyCustomer: $notifyCustomer
        ) {
          fulfillment {
            id
            status
            trackingInfo {
              company
              number
              url
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const variables = {
      fulfillmentId: formattedFulfillmentId,
      trackingInfoInput: {
        company: trackingCompany || null,
        number: trackingNumber,
        url: trackingUrl || null,
      },
      notifyCustomer: notifyCustomer ?? false,
    };

    console.log('Sending GraphQL request with variables:', JSON.stringify(variables, null, 2));

    const response = await fetch(`https://${shopifyStoreDomain}/admin/api/2024-10/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': shopifyAccessToken,
      },
      body: JSON.stringify({ query: mutation, variables }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Shopify API error:', errorText);
      return new Response(
        JSON.stringify({ error: `Shopify API error: ${response.status}`, details: errorText }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = await response.json();
    console.log('Shopify response:', JSON.stringify(result, null, 2));

    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return new Response(
        JSON.stringify({ error: 'GraphQL error', details: result.errors }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { fulfillment, userErrors } = result.data?.fulfillmentTrackingInfoUpdate || {};

    if (userErrors && userErrors.length > 0) {
      console.error('User errors:', userErrors);
      return new Response(
        JSON.stringify({ 
          error: 'Fulfillment update failed', 
          userErrors: userErrors 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        fulfillment: fulfillment,
        message: 'Tracking information updated successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in update-shopify-tracking:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
