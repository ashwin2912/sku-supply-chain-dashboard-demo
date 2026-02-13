-- Update shipments table to match the reference data structure
ALTER TABLE public.shipments
ADD COLUMN IF NOT EXISTS po_number text,
ADD COLUMN IF NOT EXISTS departure_date date,
ADD COLUMN IF NOT EXISTS carrier_name text,
ADD COLUMN IF NOT EXISTS products jsonb DEFAULT '[]'::jsonb;

-- Add comment for products structure
COMMENT ON COLUMN public.shipments.products IS 'Array of products: [{category: string, quantity: number, unit_price: number}]';

-- Rename tracking_number to tracking_id for consistency
ALTER TABLE public.shipments
RENAME COLUMN tracking_number TO tracking_id;

-- Remove the old description column as it's not in the reference
ALTER TABLE public.shipments
DROP COLUMN IF EXISTS description;