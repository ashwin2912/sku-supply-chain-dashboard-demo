-- Add warehouse receiving fields to shipments table
ALTER TABLE shipments 
ADD COLUMN IF NOT EXISTS received_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS condition_on_arrival text,
ADD COLUMN IF NOT EXISTS discrepancy_notes text,
ADD COLUMN IF NOT EXISTS received_by uuid;

-- Add RLS policy for warehouse owners to view shipments of their assigned suppliers
CREATE POLICY "Warehouse owners can view their suppliers' shipments"
ON shipments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
);

-- Add RLS policy for warehouse owners to update shipment receiving info
CREATE POLICY "Warehouse owners can update shipment receiving info"
ON shipments
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
);