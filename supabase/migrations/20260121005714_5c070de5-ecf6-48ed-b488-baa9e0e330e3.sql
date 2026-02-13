-- Add missing SELECT policy for admins and staff
CREATE POLICY "Admins and staff can view all warehouse assignments"
ON public.supplier_warehouses
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Add SELECT policy for warehouse owners
CREATE POLICY "Warehouse owners can view their assigned suppliers"
ON public.supplier_warehouses
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM warehouses w
    WHERE w.id = supplier_warehouses.warehouse_id
    AND w.owner_user_id = auth.uid()
  )
);

-- Add INSERT policy for admins and staff
CREATE POLICY "Admins and staff can insert warehouse assignments"
ON public.supplier_warehouses
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Add UPDATE policy for admins and staff
CREATE POLICY "Admins and staff can update warehouse assignments"
ON public.supplier_warehouses
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Add DELETE policy for admins and staff
CREATE POLICY "Admins and staff can delete warehouse assignments"
ON public.supplier_warehouses
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));