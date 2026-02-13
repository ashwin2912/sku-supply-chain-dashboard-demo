-- Add RLS policy to allow warehouse owners to view suppliers assigned to their warehouse
CREATE POLICY "Warehouse owners can view their assigned suppliers"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.warehouse_owners wo
    WHERE wo.user_id = auth.uid()
      AND wo.warehouse_id = profiles.assigned_warehouse_id
  )
);