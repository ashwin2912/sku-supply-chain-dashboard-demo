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
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            throw new Error('Missing authorization header');
        }

        // Initialize Supabase client
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
        const supabase = createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: authHeader } }
        });

        // Get current user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
            throw new Error('Invalid user session');
        }

        console.log(`Starting historical sync for user ${user.id}`);

        // Get Shopify token
        const { data: tokenData, error: tokenError } = await supabase
            .from('supplier_shopify_tokens')
            .select('access_token, shop_domain')
            .eq('user_id', user.id)
            .maybeSingle();

        if (tokenError || !tokenData) {
            throw new Error('Shopify store not connected');
        }

        const { access_token, shop_domain } = tokenData;

        // Fetch orders from Shopify (last 60 days)
        const twoMonthsAgo = new Date();
        twoMonthsAgo.setDate(twoMonthsAgo.getDate() - 60);

        console.log(`Fetching orders from ${shop_domain} since ${twoMonthsAgo.toISOString()}`);

        const response = await fetch(
            `https://${shop_domain}/admin/api/2024-01/orders.json?status=any&created_at_min=${twoMonthsAgo.toISOString()}&limit=250`,
            {
                headers: {
                    'X-Shopify-Access-Token': access_token,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Shopify API error for ${shop_domain}:`, errorText);
            return new Response(
                JSON.stringify({
                    error: `Shopify API Error: ${errorText}`,
                    status: response.status,
                    shop: shop_domain
                }),
                { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        const data = await response.json();
        const shopifyOrders = data.orders || [];
        console.log(`Fetched ${shopifyOrders.length} orders from Shopify`);

        let importedCount = 0;

        // Process and upsert orders
        for (const order of shopifyOrders) {
            // 1. Upsert into shopify_orders (raw data)
            const shopifyOrderData = {
                shopify_order_id: order.id.toString(),
                shop_domain: shop_domain,
                order_number: order.order_number.toString(),
                email: order.email,
                customer_name: order.customer ? `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim() : (order.billing_address?.name),
                customer_phone: order.customer?.phone || order.billing_address?.phone,
                financial_status: order.financial_status,
                fulfillment_status: order.fulfillment_status,
                total_price: parseFloat(order.total_price),
                subtotal_price: parseFloat(order.subtotal_price),
                total_tax: parseFloat(order.total_tax),
                currency: order.currency,
                line_items: order.line_items,
                shipping_address: order.shipping_address,
                billing_address: order.billing_address,
                customer_data: order.customer,
                raw_data: order,
                shopify_created_at: order.created_at,
                shopify_updated_at: order.updated_at,
                updated_at: new Date().toISOString() // Force update
            };

            const { error: rawError } = await supabase
                .from('shopify_orders')
                .upsert(shopifyOrderData, { onConflict: 'shopify_order_id' });

            if (rawError) {
                console.error(`Error saving raw order ${order.order_number}:`, rawError);
                continue;
            }

            // 2. Upsert into orders (main table)
            // First check if we have an assigned warehouse
            // Note: In a real scenario, we might need logic to route to specific warehouses.
            // For now, we use the user's primary assigned warehouse if available.

            // Get products formatted
            const products = (order.line_items || []).map((item: any) => ({
                name: item.title,
                quantity: item.quantity,
                price: item.price,
                sku: item.sku,
                variant_id: item.variant_id
            }));

            // Find if order exists
            const { data: existingOrder } = await supabase
                .from('orders')
                .select('id')
                .eq('shopify_order_id', order.id.toString())
                .maybeSingle();

            const orderPayload = {
                customer_name: shopifyOrderData.customer_name || 'Guest',
                customer_address: order.shipping_address ?
                    `${order.shipping_address.address1}, ${order.shipping_address.city}, ${order.shipping_address.country}` : 'No Address',
                products: products,
                status: order.fulfillment_status || 'pending',
                source: 'shopify',
                source_store_name: shop_domain,
                shopify_order_id: order.id.toString(),
                // We leave warehouse_id null unless we logic to assign it purely from import
                // If updating, we keep existing warehouse_id if plausible, but upsert overwrites unless we are careful.
                // Actually, for sync, we might just want to update status/details.
            };

            if (existingOrder) {
                await supabase.from('orders').update(orderPayload).eq('id', existingOrder.id);
            } else {
                // Create new
                await supabase.from('orders').insert({
                    ...orderPayload,
                    user_id: user.id
                });
            }

            importedCount++;
        }

        return new Response(
            JSON.stringify({
                success: true,
                message: `Successfully synced ${importedCount} orders`,
                count: importedCount
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

    } catch (error) {
        console.error('Error in historical sync:', error);
        return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});
