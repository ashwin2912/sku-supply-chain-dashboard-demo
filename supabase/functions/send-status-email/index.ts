import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailNotificationData {
  user_id: string;
  section_id: string;
  status: string;
  feedback?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, section_id, status, feedback }: EmailNotificationData = await req.json();

    console.log("Received email notification request:", { user_id, section_id, status });

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch user email from auth
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(user_id);

    if (userError || !userData.user) {
      throw new Error(`Failed to get user email: ${userError?.message}`);
    }

    const user_email = userData.user.email;
    if (!user_email) {
      throw new Error("User email not found");
    }

    // Fetch company name from profiles
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("company_name")
      .eq("user_id", user_id)
      .maybeSingle();

    if (profileError) {
      console.error("Error fetching profile:", profileError);
    }

    const company_name = profileData?.company_name || "Your Company";

    console.log("Fetched user data:", { user_email, company_name });

    // Get SMTP credentials
    const SMTP_USERNAME = Deno.env.get("SMTP_USERNAME");
    const SMTP_PASSWORD = Deno.env.get("SMTP_PASSWORD");
    const AWS_REGION = Deno.env.get("AWS_REGION");

    if (!SMTP_USERNAME || !SMTP_PASSWORD) {
      throw new Error("SMTP credentials not configured");
    }

    // Format section name for display
    const sectionNames: { [key: string]: string } = {
      "company-profile-legal": "Company Profile & Legal",
      "financial-tax-details": "Financial & Tax Details",
      "quality-operations": "Quality & Operations",
      "compliance-esg": "Compliance & ESG",
      insurance: "Insurance",
      "ownership-disclosures": "Ownership Disclosures",
      "agreements-pricing": "Agreements & Pricing",
    };

    const sectionDisplayName = sectionNames[section_id] || section_id;
    const statusDisplayName = status === "verified" ? "Approved" : status === "rejected" ? "Rejected" : "In Review";

    // Create email content
    const subject = `Onboarding Section ${statusDisplayName}: ${sectionDisplayName}`;

    // Use production app URL
    const appUrl = "https://orbit.bulkmagic.co";
    const dashboardUrl = `${appUrl}/onboarding-dashboard`;
    const sectionUrl = `${appUrl}/${section_id}`;

    let emailBody = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #1a1a1a; background-color: #f5f5f5; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
            .header { background-color: #137fec; padding: 30px 40px; text-align: center; }
            .logo { color: #ffffff; font-size: 28px; font-weight: bold; margin: 0; }
            .content { padding: 40px; }
            .title { color: #1a1a1a; font-size: 24px; font-weight: bold; margin: 0 0 20px 0; }
            .greeting { color: #1a1a1a; font-size: 16px; margin: 0 0 20px 0; }
            .intro { color: #4a5568; font-size: 14px; margin: 0 0 30px 0; }
            .info-box { background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #137fec; }
            .info-label { color: #4a5568; font-size: 14px; font-weight: 600; margin: 0 0 5px 0; }
            .info-value { color: #1a1a1a; font-size: 16px; margin: 0 0 15px 0; }
            .info-value:last-child { margin-bottom: 0; }
            .status-verified { color: #22c55e; font-weight: 600; }
            .status-rejected { color: #ef4444; font-weight: 600; }
            .status-review { color: #f59e0b; font-weight: 600; }
            .feedback-box { background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b; }
            .feedback-title { color: #92400e; font-size: 14px; font-weight: 600; margin: 0 0 10px 0; }
            .feedback-text { color: #92400e; font-size: 14px; margin: 0; line-height: 1.6; }
            .message-box { padding: 20px; margin: 30px 0; border-radius: 8px; }
            .message-box.verified { background-color: #f0fdf4; border-left: 4px solid #22c55e; }
            .message-box.rejected { background-color: #fef2f2; border-left: 4px solid #ef4444; }
            .message-box.review { background-color: #fffbeb; border-left: 4px solid #f59e0b; }
            .message-icon { font-size: 24px; margin-bottom: 10px; }
            .message-text { color: #1a1a1a; font-size: 14px; line-height: 1.6; margin: 0; }
            .button { display: inline-block; background-color: #137fec; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-size: 16px; font-weight: 600; margin: 20px 0; }
            .button:hover { background-color: #0d6ac9; }
            .footer { background-color: #f8fafc; padding: 30px 40px; color: #64748b; font-size: 12px; line-height: 1.6; }
            .footer-text { margin: 0 0 10px 0; }
            .footer-copyright { margin: 10px 0 0 0; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 class="logo">🎯 Orbit</h1>
            </div>
            
            <div class="content">
              <h2 class="title">Your Orbit Onboarding Update</h2>
              
              <p class="greeting">Dear ${company_name} Team,</p>
              
              <p class="intro">We wanted to update you on the status of your supplier onboarding:</p>
              
              <div class="info-box">
                <p class="info-label">Section:</p>
                <p class="info-value">${sectionDisplayName}</p>
                <p class="info-label">Status:</p>
                <p class="info-value ${status === "verified" ? "status-verified" : status === "rejected" ? "status-rejected" : "status-review"}">${statusDisplayName}</p>
              </div>
    `;

    if (feedback && feedback.trim()) {
      emailBody += `
              <div class="feedback-box">
                <p class="feedback-title">Feedback from our team:</p>
                <p class="feedback-text">${feedback}</p>
              </div>
      `;
    }

    if (status === "verified") {
      emailBody += `
              <div class="message-box verified">
                <div class="message-icon">✅</div>
                <p class="message-text">Congratulations! This section has been approved and is now complete. No further action is required for this section. You can view the status on your dashboard.</p>
              </div>
              <center>
                <a href="${dashboardUrl}" class="button">View Dashboard</a>
              </center>
      `;
    } else if (status === "rejected") {
      emailBody += `
              <div class="message-box rejected">
                <div class="message-icon">❌</div>
                <p class="message-text">This section requires your attention. Please review the feedback provided and resubmit this section with the necessary updates.</p>
              </div>
              <center>
                <a href="${sectionUrl}" class="button">Review & Resubmit</a>
              </center>
      `;
    } else {
      emailBody += `
              <div class="message-box review">
                <div class="message-icon">⌛</div>
                <p class="message-text">This section is currently under review by our team. We will notify you as soon as there is an update. You can track its progress on your dashboard.</p>
              </div>
              <center>
                <a href="${dashboardUrl}" class="button">View Dashboard</a>
              </center>
      `;
    }

    const currentYear = new Date().getFullYear();

    emailBody += `
            </div>
            
            <div class="footer">
              <p class="footer-text">If you have any questions, please reply to this email or contact your onboarding specialist.</p>
              <p class="footer-text"><strong>Best regards,</strong><br>The BulkMagic Orbit Team</p>
              <p class="footer-copyright">© ${currentYear} BulkMagic. All rights reserved.<br>BulkMagic Inc, New York, NY</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const smtpHost = `email-smtp.${AWS_REGION}.amazonaws.com`;
    const smtpPort = 587;

    const client = new SMTPClient({
      connection: {
        hostname: smtpHost,
        port: smtpPort,
        tls: true,
        auth: {
          username: SMTP_USERNAME,
          password: SMTP_PASSWORD,
        },
      },
    });

    await client.send({
      from: `BulkMagic Orbit <tech@bulkmagic.co>`,
      to: user_email,
      subject,
      html: emailBody,
    });

    await client.close();

    console.log("Email sent successfully to:", user_email);

    return new Response(JSON.stringify({ success: true, message: "Email sent successfully" }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-status-email function:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
};

serve(handler);
