import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InvitationRequest {
  email: string;
  firstName: string;
  lastName: string;
  role: 'full_access' | 'maintainer';
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, firstName, lastName, role }: InvitationRequest = await req.json();

    console.log('Sending staff invitation to:', email);

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Check if staff member exists and was previously deleted (inactive)
    const { data: existingStaff } = await supabaseAdmin
      .from('staff_members')
      .select('user_id, is_active')
      .eq('email', email)
      .single();

    if (existingStaff && !existingStaff.is_active && existingStaff.user_id) {
      console.log('Found inactive staff member, deleting old auth user:', existingStaff.user_id);
      try {
        await supabaseAdmin.auth.admin.deleteUser(existingStaff.user_id);
        console.log('Deleted old auth user for re-invitation');
      } catch (error) {
        console.error('Error deleting old auth user:', error);
        // Continue anyway - we'll try to create new user
      }
    }

    // Use the production URL for the redirect
    const appUrl = 'https://orbit.bulkmagic.co';
    
    // Try to get existing user
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users?.find(u => u.email === email);
    
    let userId: string;
    
    if (existingUser) {
      console.log('User already exists:', existingUser.id);
      userId = existingUser.id;
    } else {
      // Create the user in Supabase Auth
      const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email: email,
        email_confirm: true,
        user_metadata: {
          first_name: firstName,
          last_name: lastName,
          role: role
        }
      });

      if (createError) {
        console.error('Error creating user:', createError);
        throw createError;
      }

      console.log('User created successfully:', userData.user.id);
      userId = userData.user.id;
    }
    
    // Generate a password reset link
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'recovery',
      email: email,
      options: {
        redirectTo: `${appUrl}/setup-password`
      }
    });

    if (error) {
      console.error('Error generating invitation link:', error);
      throw error;
    }

    console.log('Invitation link generated successfully');

    // Update staff_members table with user_id (needed for deletion later)
    const { error: updateError } = await supabaseAdmin
      .from('staff_members')
      .update({ user_id: userId })
      .eq('email', email);

    if (updateError) {
      console.error('Error updating staff member with user_id:', updateError);
      // Don't throw - continue with email sending
    } else {
      console.log('Staff member updated with user_id:', userId);
    }

    // Send email using SMTP
    const smtpUsername = Deno.env.get('SMTP_USERNAME');
    const smtpPassword = Deno.env.get('SMTP_PASSWORD');
    const awsRegion = Deno.env.get('AWS_REGION') || 'us-east-1';
    const senderEmail = 'tech@bulkmagic.co'; // AWS SES verified email address

    if (!smtpUsername || !smtpPassword) {
      throw new Error('SMTP credentials not configured');
    }

    const roleLabel = role === 'full_access' ? 'Full Access' : 'Maintainer';
    const currentYear = new Date().getFullYear();
    
    const emailContent = `
Dear ${firstName} ${lastName},

You have been invited to join the BulkMagic Orbit supplier portal as a ${roleLabel}.

To activate your account and set your password, please click the secure link below.

${data.properties.action_link}

For security, this activation link will expire in 24 hours.

Your Role Permissions:

${role === 'full_access' 
  ? 'You will be able to create and manage other staff members, view suppliers, and manage all aspects of the portal.'
  : 'You will be able to view and manage supplier submissions.'
}

If you have any questions, please contact your internal administrator. If you were not expecting this invitation, please disregard this email.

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
      subject: 'Your Invitation to the BulkMagic Orbit Portal',
      content: emailContent,
    });

    await client.close();

    console.log('Invitation email sent successfully to:', email);

    return new Response(
      JSON.stringify({ success: true, message: 'Invitation sent successfully' }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error('Error in send-staff-invitation:', error);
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
