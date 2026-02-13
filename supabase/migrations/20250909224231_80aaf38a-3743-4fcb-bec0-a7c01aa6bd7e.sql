-- Create a trigger function to automatically create profiles when users sign up
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, company_name, contact_person)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'company_name', 'New Company'),
    COALESCE(NEW.raw_user_meta_data->>'contact_person', NEW.email)
  );
  RETURN NEW;
END;
$$;

-- Create the trigger to automatically create profiles for new users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create a function to update onboarding section status
CREATE OR REPLACE FUNCTION public.update_onboarding_status(
  p_user_id UUID,
  p_section_id TEXT,
  p_status TEXT,
  p_error_message TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.onboarding_sections (user_id, section_id, status, error_message)
  VALUES (p_user_id, p_section_id, p_status, p_error_message)
  ON CONFLICT (user_id, section_id) 
  DO UPDATE SET 
    status = EXCLUDED.status,
    error_message = EXCLUDED.error_message,
    updated_at = now();
END;
$$;