-- Drop the existing problematic admin policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all onboarding sections" ON onboarding_sections;

-- Create a simple and working admin policy for profiles
CREATE POLICY "Admin access to all profiles" ON profiles
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

-- Create admin policy for onboarding sections
CREATE POLICY "Admin access to all onboarding sections" ON onboarding_sections  
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

-- Also create admin policies for all other tables
CREATE POLICY "Admin access to all company profiles" ON company_profile_legal
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

CREATE POLICY "Admin access to all financial details" ON financial_tax_details
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

CREATE POLICY "Admin access to all compliance ESG" ON compliance_esg
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

CREATE POLICY "Admin access to all quality operations" ON quality_operations
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

CREATE POLICY "Admin access to all agreements pricing" ON agreements_pricing
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

CREATE POLICY "Admin access to all insurance" ON insurance
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);

CREATE POLICY "Admin access to all ownership disclosures" ON ownership_disclosures
FOR ALL USING (
  auth.jwt() ->> 'email' = 'admin@example.com'
);