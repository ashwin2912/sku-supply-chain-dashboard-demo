-- Enable real-time updates for onboarding_sections table
ALTER TABLE public.onboarding_sections REPLICA IDENTITY FULL;

-- Add the table to the supabase_realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.onboarding_sections;