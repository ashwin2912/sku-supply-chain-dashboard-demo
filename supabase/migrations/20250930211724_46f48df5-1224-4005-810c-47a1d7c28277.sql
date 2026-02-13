-- Create enum for staff roles
CREATE TYPE staff_role AS ENUM ('full_access', 'maintainer');

-- Create staff_members table
CREATE TABLE public.staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role staff_role NOT NULL DEFAULT 'maintainer',
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT false,
  user_id UUID UNIQUE REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

-- Policies for staff members
CREATE POLICY "Full access staff can view all staff"
  ON public.staff_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_members sm
      WHERE sm.user_id = auth.uid() AND sm.role = 'full_access' AND sm.is_active = true
    )
    OR has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Full access staff can insert staff"
  ON public.staff_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.staff_members sm
      WHERE sm.user_id = auth.uid() AND sm.role = 'full_access' AND sm.is_active = true
    )
    OR has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Full access staff can update staff"
  ON public.staff_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_members sm
      WHERE sm.user_id = auth.uid() AND sm.role = 'full_access' AND sm.is_active = true
    )
    OR has_role(auth.uid(), 'admin')
  );

-- Trigger to update updated_at
CREATE TRIGGER update_staff_members_updated_at
  BEFORE UPDATE ON public.staff_members
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to get staff role
CREATE OR REPLACE FUNCTION public.get_staff_role(_user_id uuid)
RETURNS staff_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT role
  FROM public.staff_members
  WHERE user_id = _user_id AND is_active = true
  LIMIT 1;
$$;