-- Add unique constraint to prevent duplicate section entries per user
ALTER TABLE public.onboarding_sections 
ADD CONSTRAINT unique_user_section 
UNIQUE (user_id, section_id);