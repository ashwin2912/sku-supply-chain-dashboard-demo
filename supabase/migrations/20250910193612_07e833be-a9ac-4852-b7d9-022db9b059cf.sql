-- Clean up duplicate and inconsistent section IDs
-- First delete the old inconsistent entries
DELETE FROM onboarding_sections 
WHERE section_id IN ('company-profile', 'financial-tax', 'ownership', 'quality', 'compliance', 'agreements');

-- Update any remaining entries to ensure consistency
UPDATE onboarding_sections 
SET section_id = CASE 
  WHEN section_id = 'company-profile' THEN 'company-profile-legal'
  WHEN section_id = 'financial-tax' THEN 'financial-tax-details'
  WHEN section_id = 'ownership' THEN 'ownership-disclosures'
  WHEN section_id = 'quality' THEN 'quality-operations'
  WHEN section_id = 'compliance' THEN 'compliance-esg'
  WHEN section_id = 'agreements' THEN 'agreements-pricing'
  ELSE section_id
END;