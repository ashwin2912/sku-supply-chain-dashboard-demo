-- Allow new staff members to activate their own account during password setup
CREATE POLICY "Users can activate their own staff account"
ON public.staff_members
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND is_active = false)
WITH CHECK (auth.uid() = user_id);