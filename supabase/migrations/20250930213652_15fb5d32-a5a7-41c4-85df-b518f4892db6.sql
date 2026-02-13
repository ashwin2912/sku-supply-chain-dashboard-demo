-- Add DELETE policy for staff members
CREATE POLICY "Full access staff and admins can delete staff"
  ON public.staff_members FOR DELETE
  USING (
    has_role(auth.uid(), 'admin')
    OR has_staff_permission(auth.uid(), 'full_access')
  );