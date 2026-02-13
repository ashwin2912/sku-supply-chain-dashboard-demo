-- Allow warehouse owners to insert inventory for their suppliers
CREATE POLICY "Warehouse owners can insert inventory for their suppliers"
ON public.inventory
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = inventory.user_id 
    AND w.owner_user_id = auth.uid()
  )
);

-- Allow warehouse owners to update inventory for their suppliers
CREATE POLICY "Warehouse owners can update their suppliers' inventory"
ON public.inventory
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 
    FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = inventory.user_id 
    AND w.owner_user_id = auth.uid()
  )
);