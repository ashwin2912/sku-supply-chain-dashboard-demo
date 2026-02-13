-- Create inventory table to track products
CREATE TABLE public.inventory (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  product_name text NOT NULL,
  product_description text,
  quantity integer NOT NULL DEFAULT 0,
  warehouse_id uuid REFERENCES public.warehouses(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create orders table for shipment orders
CREATE TABLE public.orders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  warehouse_id uuid REFERENCES public.warehouses(id),
  customer_name text NOT NULL,
  customer_address text NOT NULL,
  products jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Inventory RLS policies
CREATE POLICY "Users can view their own inventory"
  ON public.inventory FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own inventory"
  ON public.inventory FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own inventory"
  ON public.inventory FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Warehouse owners can view their suppliers' inventory"
  ON public.inventory FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN warehouses w ON w.id = p.assigned_warehouse_id
      WHERE p.user_id = inventory.user_id
      AND w.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admin and staff can view all inventory"
  ON public.inventory FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Orders RLS policies
CREATE POLICY "Users can view their own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own orders"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own orders"
  ON public.orders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Warehouse owners can view their suppliers' orders"
  ON public.orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM warehouses w
      WHERE w.id = orders.warehouse_id
      AND w.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Admin and staff can view all orders"
  ON public.orders FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'));

-- Add trigger for updated_at
CREATE TRIGGER update_inventory_updated_at
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();