-- Update the handle_new_user trigger to prevent supplier profile creation for warehouse owners
-- Check user metadata role in addition to existing checks
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only create supplier profile if user is not a staff member, warehouse owner, or admin
  IF NOT EXISTS (
    SELECT 1 FROM public.staff_members 
    WHERE email = NEW.email
  ) 
  AND NOT EXISTS (
    SELECT 1 FROM public.warehouses
    WHERE owner_email = NEW.email
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.warehouse_owners
    WHERE user_id = NEW.id
  )
  AND COALESCE(NEW.raw_user_meta_data->>'role', '') NOT IN ('warehouse_owner', 'admin')
  THEN
    INSERT INTO public.profiles (user_id, company_name, contact_person)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'company_name', 'New Company'),
      COALESCE(NEW.raw_user_meta_data->>'contact_person', NEW.email)
    );
  END IF;
  RETURN NEW;
END;
$function$;