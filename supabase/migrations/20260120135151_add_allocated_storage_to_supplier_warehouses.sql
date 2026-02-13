-- Add allocated_storage_sqft column to supplier_warehouses table
ALTER TABLE public.supplier_warehouses 
ADD COLUMN allocated_storage_sqft NUMERIC(10, 2);

-- Add comment to clarify allocated_storage_sqft field usage
COMMENT ON COLUMN public.supplier_warehouses.allocated_storage_sqft IS 'Storage capacity allocated to this supplier in square feet';

-- Add check constraint to ensure allocated storage is not negative
ALTER TABLE public.supplier_warehouses
ADD CONSTRAINT check_allocated_storage_positive 
CHECK (allocated_storage_sqft IS NULL OR allocated_storage_sqft >= 0);

-- Create function to check if total allocated storage exceeds warehouse capacity
CREATE OR REPLACE FUNCTION public.check_warehouse_storage_capacity()
RETURNS TRIGGER AS $$
DECLARE
  warehouse_capacity NUMERIC(10, 2);
  total_allocated NUMERIC(10, 2);
BEGIN
  -- Get warehouse capacity
  SELECT storage_size_sqft INTO warehouse_capacity
  FROM public.warehouses
  WHERE id = NEW.warehouse_id;
  
  -- If warehouse has no capacity set, allow allocation
  IF warehouse_capacity IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Calculate total allocated storage (including current allocation)
  SELECT COALESCE(SUM(allocated_storage_sqft), 0) INTO total_allocated
  FROM public.supplier_warehouses
  WHERE warehouse_id = NEW.warehouse_id
    AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);
  
  -- Add the new allocation
  total_allocated := total_allocated + COALESCE(NEW.allocated_storage_sqft, 0);
  
  -- Check if total exceeds capacity
  IF total_allocated > warehouse_capacity THEN
    RAISE EXCEPTION 'Total allocated storage (%) exceeds warehouse capacity (%)', 
      total_allocated, warehouse_capacity;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce storage capacity constraint
CREATE TRIGGER check_warehouse_storage_capacity_trigger
BEFORE INSERT OR UPDATE ON public.supplier_warehouses
FOR EACH ROW
WHEN (NEW.allocated_storage_sqft IS NOT NULL)
EXECUTE FUNCTION public.check_warehouse_storage_capacity();
