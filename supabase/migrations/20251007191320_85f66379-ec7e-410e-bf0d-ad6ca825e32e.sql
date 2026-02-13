-- Update the handle_new_user function to exclude warehouse owners
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only create supplier profile if user is not a staff member or warehouse owner
  IF NOT EXISTS (
    SELECT 1 FROM public.staff_members 
    WHERE email = NEW.email
  ) AND NOT EXISTS (
    SELECT 1 FROM public.warehouses
    WHERE owner_email = NEW.email
  ) THEN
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