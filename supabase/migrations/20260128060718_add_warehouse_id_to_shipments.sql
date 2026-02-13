-- Add warehouse_id column to shipments table
ALTER TABLE public.shipments
ADD COLUMN warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL;

-- Create index for faster lookups
CREATE INDEX idx_shipments_warehouse_id ON public.shipments(warehouse_id);
