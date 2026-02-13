-- Set admin@example.com as admin and all other users as suppliers
INSERT INTO public.user_roles (user_id, role)
SELECT 
  id as user_id,
  CASE 
    WHEN email = 'admin@example.com' THEN 'admin'::app_role
    ELSE 'supplier'::app_role
  END as role
FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;