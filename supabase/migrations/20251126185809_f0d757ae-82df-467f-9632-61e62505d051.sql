-- Create shopify_orders table to store processed Shopify order data
CREATE TABLE public.shopify_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shopify_order_id text NOT NULL UNIQUE,
  shop_domain text NOT NULL,
  order_number text,
  email text,
  customer_name text,
  customer_phone text,
  financial_status text,
  fulfillment_status text,
  total_price numeric,
  subtotal_price numeric,
  total_tax numeric,
  currency text,
  line_items jsonb DEFAULT '[]'::jsonb,
  shipping_address jsonb,
  billing_address jsonb,
  customer_data jsonb,
  raw_data jsonb,
  shopify_created_at timestamp with time zone,
  shopify_updated_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shopify_orders ENABLE ROW LEVEL SECURITY;

-- Admin and staff can view all Shopify orders
CREATE POLICY "Admin and staff can view all shopify orders"
ON public.shopify_orders
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_staff_permission(auth.uid(), 'any'::text)
);

-- Admin and staff can update Shopify orders
CREATE POLICY "Admin and staff can update shopify orders"
ON public.shopify_orders
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_staff_permission(auth.uid(), 'any'::text)
);

-- Add updated_at trigger
CREATE TRIGGER update_shopify_orders_updated_at
  BEFORE UPDATE ON public.shopify_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster lookups
CREATE INDEX idx_shopify_orders_shopify_id ON public.shopify_orders(shopify_order_id);
CREATE INDEX idx_shopify_orders_shop_domain ON public.shopify_orders(shop_domain);
CREATE INDEX idx_shopify_orders_created_at ON public.shopify_orders(shopify_created_at DESC);