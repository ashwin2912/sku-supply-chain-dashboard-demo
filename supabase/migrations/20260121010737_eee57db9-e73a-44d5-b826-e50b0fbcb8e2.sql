-- Drop the existing policy that only checks profiles.assigned_warehouse_id
DROP POLICY IF EXISTS "Suppliers can view their assigned warehouse" ON public.warehouses;

-- Create updated policy that checks BOTH legacy and new assignment methods
CREATE POLICY "Suppliers can view their assigned warehouses"
ON public.warehouses
FOR SELECT
USING (
  -- Legacy: Check profiles.assigned_warehouse_id
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.assigned_warehouse_id = warehouses.id
  )
  OR
  -- New: Check supplier_warehouses table
  EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    WHERE sw.user_id = auth.uid()
    AND sw.warehouse_id = warehouses.id
  )
);