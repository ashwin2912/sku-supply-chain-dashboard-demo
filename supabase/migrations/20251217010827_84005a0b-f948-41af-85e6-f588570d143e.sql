-- Create table to store Shopify OAuth tokens per supplier
CREATE TABLE public.supplier_shopify_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_domain TEXT NOT NULL,
  access_token TEXT NOT NULL,
  scope TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.supplier_shopify_tokens ENABLE ROW LEVEL SECURITY;

-- Suppliers can view their own tokens
CREATE POLICY "Suppliers can view their own tokens"
ON public.supplier_shopify_tokens
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Suppliers can insert their own tokens
CREATE POLICY "Suppliers can insert their own tokens"
ON public.supplier_shopify_tokens
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Suppliers can update their own tokens
CREATE POLICY "Suppliers can update their own tokens"
ON public.supplier_shopify_tokens
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Suppliers can delete their own tokens
CREATE POLICY "Suppliers can delete their own tokens"
ON public.supplier_shopify_tokens
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Admins and staff can view all tokens (for admin purposes)
CREATE POLICY "Admins can view all tokens"
ON public.supplier_shopify_tokens
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_staff_permission(auth.uid(), 'any')
);

-- Create updated_at trigger
CREATE TRIGGER update_supplier_shopify_tokens_updated_at
  BEFORE UPDATE ON public.supplier_shopify_tokens
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();