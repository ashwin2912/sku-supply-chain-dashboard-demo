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
    const { days } = await req.json();
    
    if (!days || days < 1 || days > 365) {
      return new Response(
        JSON.stringify({ error: 'Days must be between 1 and 365' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const shopifyAccessToken = Deno.env.get('SHOPIFY_ADMIN_ACCESS_TOKEN');
    const shopifyStoreDomain = Deno.env.get('SHOPIFY_STORE_DOMAIN');
    
    if (!shopifyAccessToken || !shopifyStoreDomain) {
      console.error('Missing Shopify credentials');
      return new Response(
        JSON.stringify({ error: 'Shopify credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    console.log(`Fetching fulfillments from ${startDate.toISOString()} to ${endDate.toISOString()}`);

    // GraphQL query to fetch orders with fulfillments
    const query = `
      query($query: String!, $first: Int!, $after: String) {
        orders(first: $first, after: $after, query: $query) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              id
              name
              createdAt
              fulfillments {
                id
                status
                createdAt
                updatedAt
                deliveredAt
                estimatedDeliveryAt
                trackingInfo {
                  number
                  url
                  company
                }
                fulfillmentLineItems(first: 50) {
                  edges {
                    node {
                      id
                      quantity
                      lineItem {
                        title
                        sku
                        quantity
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    const allFulfillments: any[] = [];
    let hasNextPage = true;
    let cursor: string | null = null;

    // Paginate through all orders
    while (hasNextPage) {
      const variables = {
        query: `created_at:>=${startDate.toISOString()} created_at:<=${endDate.toISOString()}`,
        first: 50,
        after: cursor,
      };

      console.log(`Fetching page with cursor: ${cursor}`);

      const response = await fetch(`https://${shopifyStoreDomain}/admin/api/2024-01/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': shopifyAccessToken,
        },
        body: JSON.stringify({ query, variables }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Shopify API error:', errorText);
        throw new Error(`Shopify API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.errors) {
        console.error('GraphQL errors:', result.errors);
        throw new Error(`GraphQL error: ${JSON.stringify(result.errors)}`);
      }

      const orders = result.data?.orders;
      if (!orders) {
        console.log('No orders data in response');
        break;
      }

      // Extract fulfillments from orders
      for (const edge of orders.edges) {
        const order = edge.node;
        const shopifyOrderId = order.id.replace('gid://shopify/Order/', '');
        
        for (const fulfillment of order.fulfillments) {
          const shopifyFulfillmentId = fulfillment.id.replace('gid://shopify/Fulfillment/', '');
          
          const lineItems = fulfillment.fulfillmentLineItems?.edges?.map((e: any) => ({
            id: e.node.id,
            quantity: e.node.quantity,
            title: e.node.lineItem?.title,
            sku: e.node.lineItem?.sku,
          })) || [];

          allFulfillments.push({
            shopify_order_id: shopifyOrderId,
            shopify_fulfillment_id: shopifyFulfillmentId,
            order_number: order.name,
            shop_domain: shopifyStoreDomain,
            status: fulfillment.status,
            tracking_number: fulfillment.trackingInfo?.[0]?.number || null,
            tracking_url: fulfillment.trackingInfo?.[0]?.url || null,
            tracking_company: fulfillment.trackingInfo?.[0]?.company || null,
            created_at_shopify: fulfillment.createdAt,
            updated_at_shopify: fulfillment.updatedAt,
            delivered_at: fulfillment.deliveredAt,
            estimated_delivery_at: fulfillment.estimatedDeliveryAt,
            line_items: lineItems,
            raw_data: fulfillment,
            fetched_at: new Date().toISOString(),
          });
        }
      }

      hasNextPage = orders.pageInfo.hasNextPage;
      cursor = orders.pageInfo.endCursor;
    }

    console.log(`Found ${allFulfillments.length} fulfillments`);

    // Upsert fulfillments into database
    if (allFulfillments.length > 0) {
      const { error: upsertError } = await supabase
        .from('shopify_fulfillments')
        .upsert(allFulfillments, { 
          onConflict: 'shopify_fulfillment_id',
          ignoreDuplicates: false 
        });

      if (upsertError) {
        console.error('Error upserting fulfillments:', upsertError);
        throw upsertError;
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Fetched and stored ${allFulfillments.length} fulfillments from the past ${days} days` 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in fetch-shopify-fulfillments:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
