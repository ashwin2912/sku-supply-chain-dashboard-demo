-- Create junction table for many-to-many relationship between suppliers and warehouses
CREATE TABLE public.supplier_warehouses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  warehouse_id UUID NOT NULL REFERENCES public.warehouses(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, warehouse_id)
);

-- Create indexes for better query performance
CREATE INDEX idx_supplier_warehouses_user_id ON public.supplier_warehouses(user_id);
CREATE INDEX idx_supplier_warehouses_warehouse_id ON public.supplier_warehouses(warehouse_id);

-- Enable RLS
ALTER TABLE public.supplier_warehouses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for supplier_warehouses

-- Suppliers can view their own warehouse assignments
CREATE POLICY "Suppliers can view their own warehouse assignments"
ON public.supplier_warehouses
FOR SELECT
USING (auth.uid() = user_id);

-- Admins and staff can view all warehouse assignments
CREATE POLICY "Admins and staff can view all warehouse assignments"
ON public.supplier_warehouses
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Warehouse owners can view suppliers assigned to their warehouses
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

-- Admins and staff can insert warehouse assignments
CREATE POLICY "Admins and staff can insert warehouse assignments"
ON public.supplier_warehouses
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Admins and staff can update warehouse assignments
CREATE POLICY "Admins and staff can update warehouse assignments"
ON public.supplier_warehouses
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Admins and staff can delete warehouse assignments
CREATE POLICY "Admins and staff can delete warehouse assignments"
ON public.supplier_warehouses
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Create trigger for updated_at
CREATE TRIGGER update_supplier_warehouses_updated_at
BEFORE UPDATE ON public.supplier_warehouses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Migrate existing data from assigned_warehouse_id to supplier_warehouses
INSERT INTO public.supplier_warehouses (user_id, warehouse_id)
SELECT user_id, assigned_warehouse_id
FROM public.profiles
WHERE assigned_warehouse_id IS NOT NULL
ON CONFLICT (user_id, warehouse_id) DO NOTHING;

-- Update RLS policies that reference assigned_warehouse_id to also work with supplier_warehouses

-- Update the policy for suppliers to view their assigned warehouses
-- This will work with both the old assigned_warehouse_id and new supplier_warehouses table
DROP POLICY IF EXISTS "Suppliers can view their assigned warehouse" ON warehouses;
CREATE POLICY "Suppliers can view their assigned warehouse"
ON warehouses FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.assigned_warehouse_id = warehouses.id
  )
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses
    WHERE supplier_warehouses.user_id = auth.uid()
    AND supplier_warehouses.warehouse_id = warehouses.id
  )
);

-- Update warehouse owners policy to view suppliers assigned to their warehouses
DROP POLICY IF EXISTS "Warehouse owners can view their assigned suppliers" ON profiles;
CREATE POLICY "Warehouse owners can view their assigned suppliers"
ON profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM warehouse_owners wo
    JOIN warehouses w ON w.id = wo.warehouse_id
    WHERE wo.user_id = auth.uid()
    AND (
      profiles.assigned_warehouse_id = w.id
      OR EXISTS (
        SELECT 1 FROM supplier_warehouses sw
        WHERE sw.user_id = profiles.user_id
        AND sw.warehouse_id = w.id
      )
    )
  )
);

-- Update inventory RLS policies to work with junction table
DROP POLICY IF EXISTS "Warehouse owners can view their suppliers' inventory" ON inventory;
CREATE POLICY "Warehouse owners can view their suppliers' inventory"
ON inventory FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = inventory.user_id
    AND w.owner_user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    JOIN warehouses w ON w.id = sw.warehouse_id
    WHERE sw.user_id = inventory.user_id
    AND w.owner_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Warehouse owners can insert inventory for their suppliers" ON inventory;
CREATE POLICY "Warehouse owners can insert inventory for their suppliers"
ON inventory FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = inventory.user_id
    AND w.owner_user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    JOIN warehouses w ON w.id = sw.warehouse_id
    WHERE sw.user_id = inventory.user_id
    AND w.owner_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Warehouse owners can update their suppliers' inventory" ON inventory;
CREATE POLICY "Warehouse owners can update their suppliers' inventory"
ON inventory FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = inventory.user_id
    AND w.owner_user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    JOIN warehouses w ON w.id = sw.warehouse_id
    WHERE sw.user_id = inventory.user_id
    AND w.owner_user_id = auth.uid()
  )
);

-- Update shipments RLS policies to work with junction table
DROP POLICY IF EXISTS "Warehouse owners can view their suppliers' shipments" ON shipments;
CREATE POLICY "Warehouse owners can view their suppliers' shipments"
ON shipments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    JOIN warehouses w ON w.id = sw.warehouse_id
    WHERE sw.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Warehouse owners can update shipment receiving info" ON shipments;
CREATE POLICY "Warehouse owners can update shipment receiving info"
ON shipments FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN warehouses w ON w.id = p.assigned_warehouse_id
    WHERE p.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    JOIN warehouses w ON w.id = sw.warehouse_id
    WHERE sw.user_id = shipments.user_id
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
  OR EXISTS (
    SELECT 1 FROM supplier_warehouses sw
    JOIN warehouses w ON w.id = sw.warehouse_id
    WHERE sw.user_id = shipments.user_id
    AND w.owner_user_id = auth.uid()
  )
);
