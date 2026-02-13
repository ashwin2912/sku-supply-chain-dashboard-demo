import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DeleteRequest {
  staffId: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { staffId }: DeleteRequest = await req.json();

    console.log('Deleting staff member:', staffId);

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

    // Get the staff member to find the user_id
    const { data: staffMember, error: fetchError } = await supabaseAdmin
      .from('staff_members')
      .select('user_id, email')
      .eq('id', staffId)
      .single();

    if (fetchError) {
      console.error('Error fetching staff member:', fetchError);
      throw new Error('Staff member not found');
    }

    console.log('Found staff member:', staffMember);

    // Delete from staff_members table
    const { error: deleteStaffError } = await supabaseAdmin
      .from('staff_members')
      .delete()
      .eq('id', staffId);

    if (deleteStaffError) {
      console.error('Error deleting staff member:', deleteStaffError);
      throw deleteStaffError;
    }

    console.log('Deleted from staff_members table');

    // If user_id exists, delete from auth.users
    if (staffMember.user_id) {
      console.log('Attempting to delete auth user:', staffMember.user_id);
      
      const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(
        staffMember.user_id
      );

      if (deleteUserError) {
        console.error('Error deleting user from auth:', deleteUserError);
        throw new Error(`Failed to delete user from authentication: ${deleteUserError.message}`);
      }
      
      console.log('Successfully deleted user from auth.users:', staffMember.user_id);
    } else {
      console.log('No user_id linked to staff member, skipping auth deletion');
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Staff member deleted successfully' }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error('Error in delete-staff-member:', error);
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
