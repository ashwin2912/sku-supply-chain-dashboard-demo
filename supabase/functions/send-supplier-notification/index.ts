import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationData {
  user_id: string;
  section_id: string;
  status: string;
  feedback?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, section_id, status, feedback }: NotificationData = await req.json();

    console.log('Received notification request:', { user_id, section_id, status });

    // Initialize Supabase client with service role for admin access
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get user email from auth.users
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(user_id);
    if (userError) {
      console.error('Failed to get user data:', userError);
      throw new Error(`Failed to get user data: ${userError.message}`);
    }

    const userEmail = userData.user?.email;
    if (!userEmail) {
      throw new Error('User email not found');
    }

    console.log('Sending email to:', userEmail);

    // Get company name from profiles
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('company_name')
      .eq('user_id', user_id)
      .single();

    if (profileError) {
      console.error('Failed to get profile data:', profileError);
      throw new Error(`Failed to get profile data: ${profileError.message}`);
    }

    const company_name = profile?.company_name || 'Unknown Company';

    // Get SMTP credentials
    const smtpUsername = Deno.env.get('SMTP_USERNAME');
    const smtpPassword = Deno.env.get('SMTP_PASSWORD');
    const awsRegion = Deno.env.get('AWS_REGION') || 'us-east-1';
    const senderEmail = 'tech@bulkmagic.co';

    if (!smtpUsername || !smtpPassword) {
      throw new Error('SMTP credentials not configured');
    }

    // Format section name for display
    const sectionNames: { [key: string]: string } = {
      'company-profile-legal': 'Company Profile & Legal',
      'financial-tax-details': 'Financial & Tax Details',
      'quality-operations': 'Quality & Operations',
      'compliance-esg': 'Compliance & ESG',
      'insurance': 'Insurance',
      'ownership-disclosures': 'Ownership Disclosures',
      'agreements-pricing': 'Agreements & Pricing'
    };

    const sectionDisplayName = sectionNames[section_id] || section_id;
    const statusDisplayName = status === 'verified' ? 'Approved' : status === 'recheck' ? 'Needs Revision' : status;

    // Create email content
    const subject = `Onboarding Section ${statusDisplayName}: ${sectionDisplayName}`;
    
    let emailBody = `
      <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">Supplier Onboarding Update</h2>
            
            <p>Dear ${company_name} Team,</p>
            
            <p>We wanted to update you on the status of your onboarding section:</p>
            
            <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Section:</strong> ${sectionDisplayName}</p>
              <p><strong>Status:</strong> <span style="color: ${status === 'verified' ? '#22c55e' : status === 'recheck' ? '#ef4444' : '#f59e0b'};">${statusDisplayName}</span></p>
            </div>
    `;

    if (feedback && feedback.trim()) {
      emailBody += `
            <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #92400e;">Feedback:</h4>
              <p style="margin-bottom: 0;">${feedback}</p>
            </div>
      `;
    }

    if (status === 'verified') {
      emailBody += `
            <p style="color: #22c55e;">✅ Congratulations! This section has been approved and is now complete.</p>
      `;
    } else if (status === 'recheck') {
      emailBody += `
            <p style="color: #ef4444;">❌ This section requires attention. Please review the feedback above and resubmit with the necessary updates.</p>
      `;
    }

    emailBody += `
            <p>You can access your onboarding dashboard to view the details and make any necessary updates.</p>
            
            <p>If you have any questions, please don't hesitate to contact us.</p>
            
            <p>Best regards,<br>
            The Onboarding Team</p>
          </div>
        </body>
      </html>
    `;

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
       to: userEmail,
       subject,
       html: emailBody,
     });

     await client.close();

    console.log('Email sent successfully via SMTP to:', userEmail);

    return new Response(JSON.stringify({ success: true, message: 'Email sent successfully' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders,
      },
    });

  } catch (error: any) {
    console.error('Error in send-supplier-notification function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }
};

serve(handler);
