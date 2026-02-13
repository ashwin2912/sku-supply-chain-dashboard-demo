-- Create table for Shopify fulfillments data
CREATE TABLE public.shopify_fulfillments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shopify_order_id text NOT NULL,
  shopify_fulfillment_id text NOT NULL,
  order_number text,
  shop_domain text NOT NULL,
  status text,
  tracking_number text,
  tracking_url text,
  tracking_company text,
  created_at_shopify timestamp with time zone,
  updated_at_shopify timestamp with time zone,
  delivered_at timestamp with time zone,
  estimated_delivery_at timestamp with time zone,
  line_items jsonb DEFAULT '[]'::jsonb,
  raw_data jsonb,
  fetched_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(shopify_fulfillment_id)
);

-- Enable RLS
ALTER TABLE public.shopify_fulfillments ENABLE ROW LEVEL SECURITY;

-- Admin and staff can view all fulfillments
CREATE POLICY "Admin and staff can view all fulfillments"
ON public.shopify_fulfillments
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'::text));

-- Admin and staff can update fulfillments
CREATE POLICY "Admin and staff can update fulfillments"
ON public.shopify_fulfillments
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'::text));

-- Create updated_at trigger
CREATE TRIGGER update_shopify_fulfillments_updated_at
  BEFORE UPDATE ON public.shopify_fulfillments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();