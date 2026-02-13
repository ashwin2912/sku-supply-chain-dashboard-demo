import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WarehouseInvitationRequest {
  warehouseId: string;
  email: string;
  name: string;
  facilityLead?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { warehouseId, email, name, facilityLead }: WarehouseInvitationRequest = await req.json();

    console.log("Sending warehouse owner invitation to:", email);

    // Check if user already exists
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const existingUser = existingUsers?.users.find(u => u.email === email);

    let userId: string;

    if (existingUser) {
      console.log("User already exists:", existingUser.id);
      userId = existingUser.id;
    } else {
      // Create auth user with temporary password
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          warehouse_name: name,
          role: "warehouse_owner",
        },
      });

      if (authError) {
        console.error("Auth error:", authError);
        throw authError;
      }

      console.log("Auth user created:", authData.user.id);
      userId = authData.user.id;
    }

    // Update warehouse with owner information
    const { error: updateError } = await supabase
      .from("warehouses")
      .update({
        owner_email: email,
        owner_user_id: userId,
      })
      .eq("id", warehouseId);

    if (updateError) {
      console.error("Warehouse update error:", updateError);
      throw updateError;
    }

    // Create or update warehouse owner record
    const { error: ownerError } = await supabase
      .from("warehouse_owners")
      .upsert({
        user_id: userId,
        warehouse_id: warehouseId,
        role: "owner",
      }, {
        onConflict: "user_id,warehouse_id"
      });

    if (ownerError) {
      console.error("Warehouse owner record error:", ownerError);
      throw ownerError;
    }

    // Generate password reset link with redirect to setup password page
    const appUrl = 'https://orbit.bulkmagic.co';
    const { data: resetData, error: resetError } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: email,
      options: {
        redirectTo: `${appUrl}/setup-password`
      }
    });

    if (resetError) {
      console.error("Reset link error:", resetError);
      throw resetError;
    }

    console.log("Password reset link generated");

    // Send email using SMTP
    const smtpUsername = Deno.env.get('SMTP_USERNAME');
    const smtpPassword = Deno.env.get('SMTP_PASSWORD');
    const awsRegion = Deno.env.get('AWS_REGION') || 'us-east-1';
    const senderEmail = 'tech@bulkmagic.co'; // AWS SES verified email address

    if (!smtpUsername || !smtpPassword) {
      throw new Error('SMTP credentials not configured');
    }

    const currentYear = new Date().getFullYear();
    
    const emailContent = `
Dear ${name} Team,

You have been invited to manage the ${name} warehouse on the BulkMagic Orbit portal.

To activate your account and set your password, please click the secure link below.

${resetData.properties.action_link}

For security, this activation link will expire in 24 hours.

Once your account is set up, you can log in to view and manage your assigned suppliers.

If you have any questions, please contact your administrator. If you were not expecting this invitation, please disregard this email.

Best regards,
The BulkMagic Orbit Team

© ${currentYear} BulkMagic. All rights reserved.
BulkMagic Inc, New York, NY
    `.trim();

    const smtpHost = `email-smtp.${awsRegion}.amazonaws.com`;
    const smtpPort = 587;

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
      from: `BulkMagic Orbit <${senderEmail}>`,
      to: email,
      subject: 'Activate Your BulkMagic Orbit Warehouse Account',
      content: emailContent,
    });

    await client.close();

    console.log('Invitation email sent successfully to:', email);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Warehouse owner invitation sent successfully",
        userId: userId,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-warehouse-invitation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
