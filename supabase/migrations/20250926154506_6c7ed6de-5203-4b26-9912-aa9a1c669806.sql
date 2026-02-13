-- Fix the notify_status_change function to remove net.http_post dependency
-- since net extension is not available

CREATE OR REPLACE FUNCTION public.notify_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- For now, we'll just handle status changes without sending emails
  -- Email notifications can be implemented later using edge functions
  -- that are triggered from the client side
  
  RETURN NEW;
END;
$function$;