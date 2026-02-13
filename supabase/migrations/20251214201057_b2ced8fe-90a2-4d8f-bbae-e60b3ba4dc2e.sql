-- Add shopify_domain to profiles table
ALTER TABLE public.profiles
ADD COLUMN shopify_domain text;

-- Add source columns to orders table to track where orders came from
ALTER TABLE public.orders
ADD COLUMN source text DEFAULT 'manual',
ADD COLUMN shopify_order_id text,
ADD COLUMN source_store_name text;

-- Create unique index to prevent duplicate Shopify orders
CREATE UNIQUE INDEX idx_orders_shopify_order_id ON public.orders(shopify_order_id) WHERE shopify_order_id IS NOT NULL;