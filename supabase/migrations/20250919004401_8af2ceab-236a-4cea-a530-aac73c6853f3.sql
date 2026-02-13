-- Enable real-time updates for onboarding_sections table
ALTER TABLE public.onboarding_sections REPLICA IDENTITY FULL;

-- Add the table to the realtime publication if it's not already there
DO $$
BEGIN
  -- Check if the table is already in the publication
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'onboarding_sections'
  ) THEN
    -- Add table to realtime publication
    ALTER PUBLICATION supabase_realtime ADD TABLE public.onboarding_sections;
  END IF;
END $$;