-- Create missing profile for existing user with onboarding data
INSERT INTO profiles (user_id, company_name, contact_person)
SELECT 
  '596407b8-5795-4a65-8d0f-a08b24a6a192',
  'Demo Supplier Company',
  'John Doe'
WHERE NOT EXISTS (
  SELECT 1 FROM profiles WHERE user_id = '596407b8-5795-4a65-8d0f-a08b24a6a192'
);

-- Update admin RLS policies to allow admin users to view all data
CREATE POLICY "Admins can view all profiles" ON profiles
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.email = 'admin@example.com'
  )
);

-- Allow admins to view all onboarding sections  
CREATE POLICY "Admins can view all onboarding sections" ON onboarding_sections
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.email = 'admin@example.com'
  )
);