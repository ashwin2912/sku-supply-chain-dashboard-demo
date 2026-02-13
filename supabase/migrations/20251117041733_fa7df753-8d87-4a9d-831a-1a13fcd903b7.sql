-- Create table for storing Shopify webhooks
CREATE TABLE public.shopify_webhooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  topic TEXT NOT NULL,
  shop_domain TEXT NOT NULL,
  payload JSONB NOT NULL,
  received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shopify_webhooks ENABLE ROW LEVEL SECURITY;

-- Admin and staff can view all webhooks
CREATE POLICY "Admin and staff can view all shopify webhooks"
  ON public.shopify_webhooks
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_staff_permission(auth.uid(), 'any'::text)
  );

-- Admin and staff can update webhooks (to mark as processed)
CREATE POLICY "Admin and staff can update shopify webhooks"
  ON public.shopify_webhooks
  FOR UPDATE
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_staff_permission(auth.uid(), 'any'::text)
  );

-- Create trigger for updated_at
CREATE TRIGGER update_shopify_webhooks_updated_at
  BEFORE UPDATE ON public.shopify_webhooks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster queries
CREATE INDEX idx_shopify_webhooks_topic ON public.shopify_webhooks(topic);
CREATE INDEX idx_shopify_webhooks_shop_domain ON public.shopify_webhooks(shop_domain);
CREATE INDEX idx_shopify_webhooks_received_at ON public.shopify_webhooks(received_at DESC);