-- Drop existing problematic policies
DROP POLICY IF EXISTS "Full access staff can view all staff" ON public.staff_members;
DROP POLICY IF EXISTS "Full access staff can insert staff" ON public.staff_members;
DROP POLICY IF EXISTS "Full access staff can update staff" ON public.staff_members;

-- Create security definer function to check staff permissions (bypasses RLS)
CREATE OR REPLACE FUNCTION public.has_staff_permission(_user_id uuid, _permission text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_members
    WHERE user_id = _user_id 
      AND is_active = true
      AND (
        (_permission = 'full_access' AND role = 'full_access')
        OR _permission = 'any'
      )
  );
$$;

-- Create new policies using the security definer function
CREATE POLICY "Staff and admins can view all staff"
  ON public.staff_members FOR SELECT
  USING (
    has_role(auth.uid(), 'admin')
    OR has_staff_permission(auth.uid(), 'any')
  );

CREATE POLICY "Full access staff and admins can insert staff"
  ON public.staff_members FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'admin')
    OR has_staff_permission(auth.uid(), 'full_access')
  );

CREATE POLICY "Full access staff and admins can update staff"
  ON public.staff_members FOR UPDATE
  USING (
    has_role(auth.uid(), 'admin')
    OR has_staff_permission(auth.uid(), 'full_access')
  );