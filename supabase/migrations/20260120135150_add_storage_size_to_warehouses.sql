-- Add storage_size_sqft column to warehouses table
ALTER TABLE public.warehouses 
ADD COLUMN storage_size_sqft NUMERIC(10, 2);

-- Add comment to clarify storage_size_sqft field usage
COMMENT ON COLUMN public.warehouses.storage_size_sqft IS 'Total storage capacity of the warehouse in square feet';
