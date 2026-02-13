import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Product {
  category: string;
  quantity: number;
  unit_price: number;
  condition_on_arrival?: string;
  discrepancy_notes?: string;
}

interface NotificationRequest {
  shipment_id: string;
  po_number: string;
  tracking_id: string;
  products: Product[];
  supplier_user_id: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { shipment_id, po_number, tracking_id, products, supplier_user_id }: NotificationRequest = await req.json();

    console.log("Processing shipment received notification:", {
      shipment_id,
      po_number,
      supplier_user_id,
      products_count: products?.length,
    });

    // Get supplier email from auth.users
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(supplier_user_id);

    if (userError || !userData.user) {
      throw new Error(`Failed to get supplier email: ${userError?.message}`);
    }

    const supplierEmail = userData.user.email;
    if (!supplierEmail) {
      throw new Error("Supplier email not found");
    }

    // Get supplier company info
    const { data: profileData } = await supabase
      .from("profiles")
      .select("company_name")
      .eq("user_id", supplier_user_id)
      .maybeSingle();

    const companyName = profileData?.company_name || "Your Company";
    const currentYear = new Date().getFullYear();
    const receivedDateTime = new Date().toLocaleString();

    // Build product details
    let productsText = "";

    if (products && products.length > 0) {
      productsText = "\n\nProduct Details:\n";

      products.forEach((product, idx) => {
        productsText += `\nProduct ${idx + 1}: ${product.category}\n`;
        productsText += `Quantity Received: ${product.quantity}\n`;
        productsText += `Unit Price: $${product.unit_price.toFixed(2)}\n`;
        if (product.condition_on_arrival) {
          productsText += `Condition: ${product.condition_on_arrival}\n`;
        }
        if (product.discrepancy_notes) {
          productsText += `Notes: ${product.discrepancy_notes}\n`;
        }
      });
    }

    // Prepare email content
    const subject = `BulkMagic Orbit: Shipment Received for PO ${po_number}`;
    const textBody = `
Shipment Receipt Confirmation

Dear ${companyName} Team,

This is to confirm that your shipment for PO ${po_number} has been received and processed at our warehouse facility.

Below is a summary of the items received.

Shipment Summary:
PO Number: ${po_number}
Tracking ID: ${tracking_id}
Received On: ${receivedDateTime}

Please review the product details below. Any discrepancies noted in condition or quantity will be reflected in your portal and may require further action.
${productsText}

You can view the full details and history for this shipment by logging into your BulkMagic Orbit portal.

If you have any questions, please reply to this email or contact your warehouse representative.

Best regards,
The BulkMagic Orbit Team

© ${currentYear} BulkMagic. All rights reserved.
BulkMagic Inc, New York, NY
    `.trim();

    // Send email using AWS SES
    const smtpUsername = Deno.env.get("SMTP_USERNAME");
    const smtpPassword = Deno.env.get("SMTP_PASSWORD");
    const awsRegion = Deno.env.get("AWS_REGION");

    if (!smtpUsername || !smtpPassword) {
      console.error("SMTP credentials not configured");
      throw new Error("SMTP credentials not configured");
    }

    const smtpHost = `email-smtp.${awsRegion}.amazonaws.com`;
    const smtpPort = 587;

    console.log("Sending email via AWS SES:", {
      to: supplierEmail,
      subject,
      smtpHost,
      smtpPort,
    });

    // Send email using SMTP
    const client = new SMTPClient({
      connection: {
        hostname: smtpHost,
        port: smtpPort,
        tls: true,
        auth: {
          username: smtpUsername,
          password: smtpPassword,
        },
      },
    });

    await client.send({
      from: `BulkMagic Orbit <tech@bulkmagic.co>`,
      to: supplierEmail,
      subject: subject,
      content: textBody,
    });

    await client.close();

    console.log("Email sent successfully to:", supplierEmail);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Notification sent successfully",
        recipient: supplierEmail,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      },
    );
  } catch (error: any) {
    console.error("Error in send-shipment-received-notification:", error);
    return new Response(
      JSON.stringify({
        error: error.message,
        success: false,
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      },
    );
  }
};

serve(handler);
