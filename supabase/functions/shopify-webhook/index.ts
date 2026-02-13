import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-shopify-topic, x-shopify-hmac-sha256, x-shopify-shop-domain',
};

interface WebhookPayload {
  [key: string]: any;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Received Shopify webhook request");

    // Get Shopify webhook headers
    const topic = req.headers.get('x-shopify-topic');
    const hmac = req.headers.get('x-shopify-hmac-sha256');
    const shopDomain = req.headers.get('x-shopify-shop-domain');

    if (!topic || !shopDomain) {
      console.error("Missing required Shopify headers");
      return new Response(
        JSON.stringify({ error: 'Missing required Shopify headers' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the raw body for HMAC validation
    const rawBody = await req.text();
    let payload: WebhookPayload;

    try {
      payload = JSON.parse(rawBody);
    } catch (e) {
      console.error("Failed to parse webhook payload:", e);
      return new Response(
        JSON.stringify({ error: 'Invalid JSON payload' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify HMAC signature if secret is configured
    const shopifyWebhookSecret = Deno.env.get('SHOPIFY_WEBHOOK_SECRET');
    if (shopifyWebhookSecret && hmac) {
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(shopifyWebhookSecret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      
      const signature = await crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(rawBody)
      );
      
      const hashArray = Array.from(new Uint8Array(signature));
      const hashBase64 = btoa(String.fromCharCode(...hashArray));
      
      if (hashBase64 !== hmac) {
        console.error("HMAC verification failed");
        return new Response(
          JSON.stringify({ error: 'Invalid HMAC signature' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      console.log("HMAC verified successfully");
    } else {
      console.warn("SHOPIFY_WEBHOOK_SECRET not configured - skipping HMAC verification");
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Store webhook in database
    const { data, error } = await supabase
      .from('shopify_webhooks')
      .insert({
        topic,
        shop_domain: shopDomain,
        payload,
        received_at: new Date().toISOString(),
        processed: false,
      })
      .select()
      .single();

    if (error) {
      console.error("Error storing webhook:", error);
      return new Response(
        JSON.stringify({ error: 'Failed to store webhook', details: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Webhook stored successfully:`, { id: data.id, topic, shopDomain });

    // Process order webhooks
    if (topic === 'orders/create' || topic === 'orders/updated') {
      try {
        const order = payload;
        
        // Extract customer name
        let customerName = '';
        if (order.customer) {
          customerName = `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim();
        }

        // Prepare order data for shopify_orders table (raw data)
        const shopifyOrderData = {
          shopify_order_id: order.id?.toString(),
          shop_domain: shopDomain,
          order_number: order.order_number?.toString() || order.name,
          email: order.email,
          customer_name: customerName || order.billing_address?.name,
          customer_phone: order.customer?.phone || order.billing_address?.phone,
          financial_status: order.financial_status,
          fulfillment_status: order.fulfillment_status,
          total_price: parseFloat(order.total_price) || 0,
          subtotal_price: parseFloat(order.subtotal_price) || 0,
          total_tax: parseFloat(order.total_tax) || 0,
          currency: order.currency,
          line_items: order.line_items || [],
          shipping_address: order.shipping_address,
          billing_address: order.billing_address,
          customer_data: order.customer,
          raw_data: order,
          shopify_created_at: order.created_at,
          shopify_updated_at: order.updated_at,
        };

        // Insert or update in shopify_orders table
        const { error: shopifyOrderError } = await supabase
          .from('shopify_orders')
          .upsert(shopifyOrderData, {
            onConflict: 'shopify_order_id',
          });

        if (shopifyOrderError) {
          console.error("Error storing shopify order:", shopifyOrderError);
        } else {
          console.log(`Shopify order processed: ${shopifyOrderData.order_number}`);
        }

        // Find supplier by shopify_domain
        const { data: supplierProfile, error: supplierError } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('shopify_domain', shopDomain)
          .maybeSingle();
        
        // Get first assigned warehouse for this supplier
        let warehouseId: string | null = null;
        if (supplierProfile) {
          const { data: warehouseAssignment } = await supabase
            .from('supplier_warehouses')
            .select('warehouse_id')
            .eq('user_id', supplierProfile.user_id)
            .limit(1)
            .maybeSingle();
          warehouseId = warehouseAssignment?.warehouse_id || null;
        }

        if (supplierError) {
          console.error("Error finding supplier:", supplierError);
        } else if (supplierProfile) {
          console.log(`Found supplier for domain ${shopDomain}:`, supplierProfile.user_id);

          // Build customer address from shipping address
          const shippingAddr = order.shipping_address || order.billing_address;
          let customerAddress = '';
          if (shippingAddr) {
            customerAddress = [
              shippingAddr.address1,
              shippingAddr.address2,
              shippingAddr.city,
              shippingAddr.province,
              shippingAddr.zip,
              shippingAddr.country
            ].filter(Boolean).join(', ');
          }

          // Transform line items for orders table
          const products = (order.line_items || []).map((item: any) => ({
            name: item.title || item.name,
            quantity: item.quantity,
            sku: item.sku,
            price: item.price,
          }));

          // Check if order already exists
          const { data: existingOrder } = await supabase
            .from('orders')
            .select('id')
            .eq('shopify_order_id', order.id?.toString())
            .maybeSingle();

          if (existingOrder) {
            // Update existing order
            const { error: updateError } = await supabase
              .from('orders')
              .update({
                customer_name: customerName || shippingAddr?.name || 'Unknown',
                customer_address: customerAddress || 'Unknown',
                products,
                status: order.fulfillment_status || 'pending',
                source_store_name: shopDomain,
              })
              .eq('id', existingOrder.id);

            if (updateError) {
              console.error("Error updating supplier order:", updateError);
            } else {
              console.log(`Updated supplier order for: ${customerName}`);
            }
          } else {
            // Create new order in supplier's orders table
            const { error: orderInsertError } = await supabase
              .from('orders')
              .insert({
                user_id: supplierProfile.user_id,
                warehouse_id: warehouseId,
                customer_name: customerName || shippingAddr?.name || 'Unknown',
                customer_address: customerAddress || 'Unknown',
                products,
                status: 'pending',
                source: 'shopify',
                shopify_order_id: order.id?.toString(),
                source_store_name: shopDomain,
              });

            if (orderInsertError) {
              console.error("Error creating supplier order:", orderInsertError);
            } else {
              console.log(`Created supplier order for: ${customerName}`);
            }
          }
        } else {
          console.log(`No supplier found for domain: ${shopDomain}`);
        }
          
        // Mark webhook as processed
        await supabase
          .from('shopify_webhooks')
          .update({ processed: true })
          .eq('id', data.id);
      } catch (orderError) {
        console.error("Error processing order webhook:", orderError);
      }
    }

    // Return success response to Shopify
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Webhook received and stored',
        webhook_id: data.id 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error("Unexpected error processing webhook:", error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        details: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
};

serve(handler);
