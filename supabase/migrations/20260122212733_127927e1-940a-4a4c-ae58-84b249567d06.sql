ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS orbit_brand_id text;

CREATE INDEX IF NOT EXISTS idx_profiles_orbit_brand_id ON public.profiles (orbit_brand_id);