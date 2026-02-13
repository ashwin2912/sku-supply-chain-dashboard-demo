-- Rename storage_vendors table to warehouses
ALTER TABLE storage_vendors RENAME TO warehouses;

-- Add owner fields to warehouses table
ALTER TABLE warehouses ADD COLUMN owner_email text;
ALTER TABLE warehouses ADD COLUMN owner_user_id uuid REFERENCES auth.users(id);
ALTER TABLE warehouses ADD COLUMN is_active boolean DEFAULT false;

-- Update the foreign key reference in profiles table
ALTER TABLE profiles RENAME COLUMN assigned_vendor_id TO assigned_warehouse_id;

-- Update RLS policies for warehouses
DROP POLICY IF EXISTS "Admins and staff can view all storage vendors" ON warehouses;
DROP POLICY IF EXISTS "Admins and staff can insert storage vendors" ON warehouses;
DROP POLICY IF EXISTS "Admins and staff can update storage vendors" ON warehouses;
DROP POLICY IF EXISTS "Admins and staff can delete storage vendors" ON warehouses;
DROP POLICY IF EXISTS "Suppliers can view their assigned vendor" ON warehouses;

-- Create new RLS policies for warehouses
CREATE POLICY "Admins and staff can view all warehouses"
ON warehouses FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

CREATE POLICY "Admins and staff can insert warehouses"
ON warehouses FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

CREATE POLICY "Admins and staff can update warehouses"
ON warehouses FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

CREATE POLICY "Admins and staff can delete warehouses"
ON warehouses FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

CREATE POLICY "Suppliers can view their assigned warehouse"
ON warehouses FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.assigned_warehouse_id = warehouses.id
  )
);

CREATE POLICY "Warehouse owners can view their own warehouse"
ON warehouses FOR SELECT
USING (auth.uid() = owner_user_id);

CREATE POLICY "Warehouse owners can update their own warehouse"
ON warehouses FOR UPDATE
USING (auth.uid() = owner_user_id);

-- Create warehouse_role enum
CREATE TYPE warehouse_role AS ENUM ('owner');

-- Create warehouse_owners table for role management
CREATE TABLE warehouse_owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id) ON DELETE CASCADE NOT NULL,
  role warehouse_role NOT NULL DEFAULT 'owner',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, warehouse_id)
);

-- Enable RLS on warehouse_owners
ALTER TABLE warehouse_owners ENABLE ROW LEVEL SECURITY;

-- Create policies for warehouse_owners
CREATE POLICY "Admins and staff can view all warehouse owners"
ON warehouse_owners FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

CREATE POLICY "Warehouse owners can view their own record"
ON warehouse_owners FOR SELECT
USING (auth.uid() = user_id);

-- Function to check if user is warehouse owner
CREATE OR REPLACE FUNCTION public.is_warehouse_owner(_user_id uuid, _warehouse_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.warehouse_owners
    WHERE user_id = _user_id
      AND warehouse_id = _warehouse_id
  );
$$;

-- Trigger for updating updated_at
CREATE TRIGGER update_warehouses_updated_at
  BEFORE UPDATE ON warehouses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_warehouse_owners_updated_at
  BEFORE UPDATE ON warehouse_owners
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();