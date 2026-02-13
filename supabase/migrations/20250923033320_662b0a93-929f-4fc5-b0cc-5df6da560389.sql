-- Update the function to fix the security warning by setting search_path
CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS TRIGGER AS $$
DECLARE
  user_email text;
  company_name text;
BEGIN
  -- Only send notification for status changes to 'verified' or 'rejected'
  IF NEW.status IN ('verified', 'rejected') AND (OLD.status IS NULL OR OLD.status != NEW.status) THEN
    
    -- Get user email from auth.users and company name from profiles
    SELECT au.email, p.company_name 
    INTO user_email, company_name
    FROM auth.users au
    JOIN public.profiles p ON p.user_id = au.id
    WHERE au.id = NEW.user_id;
    
    -- Call the edge function to send email
    PERFORM net.http_post(
      url := 'https://frmkrbjdreaghhkkffrz.supabase.co/functions/v1/send-status-email',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZybWtyYmpkcmVhZ2hoa2tmZnJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNjMwNzIsImV4cCI6MjA3MjkzOTA3Mn0.ITNCnrpEiM0Lg1obO0j_0tG4FrtvMJGJaV7ryV-Fpp0"}'::jsonb,
      body := jsonb_build_object(
        'user_email', user_email,
        'company_name', company_name,
        'section_id', NEW.section_id,
        'status', NEW.status,
        'feedback', NEW.error_message
      )
    );
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;