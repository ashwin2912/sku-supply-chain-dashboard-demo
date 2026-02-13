-- Clean up all supplier and warehouse owner data, keeping only admin

-- Delete all shipments
DELETE FROM public.shipments;

-- Delete all onboarding sections
DELETE FROM public.onboarding_sections;

-- Delete all supplier-related documents
DELETE FROM public.insurance;
DELETE FROM public.ownership_disclosures;
DELETE FROM public.agreements_pricing;
DELETE FROM public.quality_operations;
DELETE FROM public.compliance_esg;
DELETE FROM public.financial_tax_details;
DELETE FROM public.company_profile_legal;

-- Delete all warehouse owners
DELETE FROM public.warehouse_owners;

-- Delete all warehouses
DELETE FROM public.warehouses;

-- Delete all supplier profiles
DELETE FROM public.profiles;

-- Delete all staff members
DELETE FROM public.staff_members;

-- Delete all user roles except admin
DELETE FROM public.user_roles 
WHERE role != 'admin';

-- Delete all auth users except admin (admin@example.com)
-- This uses the auth admin API through a function
DO $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN 
    SELECT id, email 
    FROM auth.users 
    WHERE email != 'admin@example.com'
  LOOP
    -- Delete the user from auth.users (cascade will handle related records)
    DELETE FROM auth.users WHERE id = user_record.id;
  END LOOP;
END $$;