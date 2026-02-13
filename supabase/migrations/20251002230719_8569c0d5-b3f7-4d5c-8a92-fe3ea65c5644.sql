-- Drop existing triggers that create supplier records for all users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_role ON auth.users;

-- Drop the old functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_new_user_role();

-- Create improved function that only creates supplier profile for non-staff users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only create supplier profile if user is not a staff member
  IF NOT EXISTS (
    SELECT 1 FROM public.staff_members 
    WHERE email = NEW.email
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
$$;

-- Create improved function that only creates supplier role for non-staff users
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only create supplier role if user is not a staff member
  IF NOT EXISTS (
    SELECT 1 FROM public.staff_members 
    WHERE email = NEW.email
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'supplier');
  END IF;
  RETURN NEW;
END;
$$;

-- Recreate triggers with the improved functions
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_role();