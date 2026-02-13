-- Drop the problematic policy that causes infinite recursion
DROP POLICY IF EXISTS "Warehouse owners can view their assigned suppliers" 
ON public.supplier_warehouses;

-- Recreate using warehouse_owners table (breaks the circular dependency)
CREATE POLICY "Warehouse owners can view their assigned suppliers"
ON public.supplier_warehouses
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM warehouse_owners wo
    WHERE wo.warehouse_id = supplier_warehouses.warehouse_id
    AND wo.user_id = auth.uid()
  )
);