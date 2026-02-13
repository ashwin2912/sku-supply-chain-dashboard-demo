-- Add policy to allow inactive staff members to view their own record for password setup
CREATE POLICY "Users can view their own staff record for activation"
ON public.staff_members
FOR SELECT
USING (auth.uid() = user_id);