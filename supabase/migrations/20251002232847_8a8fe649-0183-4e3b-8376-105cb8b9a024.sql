-- Add approved_by field to track which staff member approved each section
ALTER TABLE public.onboarding_sections
ADD COLUMN approved_by uuid REFERENCES auth.users(id);

-- Add comment to explain the field
COMMENT ON COLUMN public.onboarding_sections.approved_by IS 'Staff member or admin who approved this section';