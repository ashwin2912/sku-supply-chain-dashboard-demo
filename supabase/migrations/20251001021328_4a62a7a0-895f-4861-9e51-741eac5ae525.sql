-- Add assigned_vendor_id to profiles table
ALTER TABLE public.profiles 
ADD COLUMN assigned_vendor_id UUID REFERENCES public.storage_vendors(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX idx_profiles_assigned_vendor ON public.profiles(assigned_vendor_id);