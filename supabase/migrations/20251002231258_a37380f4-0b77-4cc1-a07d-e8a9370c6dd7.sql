-- Update RLS policies to grant staff members the same access as admins for supplier management

-- Profiles table - allow staff to view and manage all profiles
DROP POLICY IF EXISTS "Admin access to all profiles" ON public.profiles;
CREATE POLICY "Admin and staff access to all profiles"
ON public.profiles
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Company Profile Legal - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all company profiles" ON public.company_profile_legal;
CREATE POLICY "Admin and staff access to all company profiles"
ON public.company_profile_legal
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Financial Tax Details - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all financial details" ON public.financial_tax_details;
CREATE POLICY "Admin and staff access to all financial details"
ON public.financial_tax_details
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Agreements Pricing - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all agreements pricing" ON public.agreements_pricing;
CREATE POLICY "Admin and staff access to all agreements pricing"
ON public.agreements_pricing
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Insurance - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all insurance" ON public.insurance;
CREATE POLICY "Admin and staff access to all insurance"
ON public.insurance
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Compliance ESG - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all compliance ESG" ON public.compliance_esg;
CREATE POLICY "Admin and staff access to all compliance ESG"
ON public.compliance_esg
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Quality Operations - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all quality operations" ON public.quality_operations;
CREATE POLICY "Admin and staff access to all quality operations"
ON public.quality_operations
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Ownership Disclosures - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all ownership disclosures" ON public.ownership_disclosures;
CREATE POLICY "Admin and staff access to all ownership disclosures"
ON public.ownership_disclosures
FOR ALL
USING (
  (auth.jwt() ->> 'email'::text) = 'admin@example.com'::text
  OR has_staff_permission(auth.uid(), 'any'::text)
);

-- Onboarding Sections - allow staff to manage
DROP POLICY IF EXISTS "Admin access to all onboarding sections" ON public.onboarding_sections;
CREATE POLICY "Admin and staff access to all onboarding sections"
ON public.onboarding_sections
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_staff_permission(auth.uid(), 'any'::text)
);