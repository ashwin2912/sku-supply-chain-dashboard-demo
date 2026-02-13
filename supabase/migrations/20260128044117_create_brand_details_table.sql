-- Create brand_details table to store comprehensive onboarding information
CREATE TABLE public.brand_details (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Company Details (Step 1)
  brand_name TEXT,
  what_they_sell TEXT,
  country_founded TEXT,
  brand_status TEXT,
  current_sales TEXT,
  us_entry_timeline TEXT,

  -- Business Address (Step 2)
  street_address TEXT,
  city TEXT,
  state_province TEXT,
  postal_code TEXT,
  address_country TEXT,

  -- Ownership Information (Step 3)
  legal_entity_name TEXT,
  entity_type TEXT,
  primary_owner_name TEXT,
  owner_title TEXT,
  ownership_percentage NUMERIC,
  disclosures TEXT,

  -- Product Categories (Step 4)
  product_categories TEXT[],
  specific_products TEXT,

  -- Manufacturing Information (Step 5)
  manufacturing_countries TEXT[],
  has_us_manufacturing BOOLEAN DEFAULT FALSE,
  manufacturing_details TEXT,

  -- Sales Channels (Step 6)
  target_sales_channels TEXT[],
  target_geographies TEXT[],
  target_customers TEXT,
  target_volume TEXT,
  additional_info TEXT,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.brand_details ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own brand details"
ON public.brand_details
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own brand details"
ON public.brand_details
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own brand details"
ON public.brand_details
FOR UPDATE
USING (auth.uid() = user_id);

-- Service role can manage all brand details (for edge functions)
CREATE POLICY "Service role can manage all brand details"
ON public.brand_details
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_brand_details_updated_at
BEFORE UPDATE ON public.brand_details
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster lookups
CREATE INDEX idx_brand_details_user_id ON public.brand_details(user_id);
