-- Fix inconsistent section IDs in onboarding_sections table
UPDATE onboarding_sections 
SET section_id = 'company-profile-legal' 
WHERE section_id = 'company-profile';

UPDATE onboarding_sections 
SET section_id = 'financial-tax-details' 
WHERE section_id = 'financial-tax';

UPDATE onboarding_sections 
SET section_id = 'ownership-disclosures' 
WHERE section_id = 'ownership';

UPDATE onboarding_sections 
SET section_id = 'quality-operations' 
WHERE section_id = 'quality';

UPDATE onboarding_sections 
SET section_id = 'compliance-esg' 
WHERE section_id = 'compliance';

UPDATE onboarding_sections 
SET section_id = 'agreements-pricing' 
WHERE section_id = 'agreements';