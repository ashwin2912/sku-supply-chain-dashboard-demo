-- Add facility_lead column to warehouses table
ALTER TABLE public.warehouses 
ADD COLUMN facility_lead text;

-- Add comment to clarify is_active field usage
COMMENT ON COLUMN public.warehouses.is_active IS 'Warehouse status: false = pending (awaiting password setup), true = active';