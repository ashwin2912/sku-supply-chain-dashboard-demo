-- Allow warehouse owners to update orders for their suppliers
CREATE POLICY "Warehouse owners can update their suppliers' orders"
ON orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM warehouses w
    WHERE w.id = orders.warehouse_id
    AND w.owner_user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM warehouses w
    WHERE w.id = orders.warehouse_id
    AND w.owner_user_id = auth.uid()
  )
);