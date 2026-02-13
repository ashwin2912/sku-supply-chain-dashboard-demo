-- Create a sequence for PO numbers
CREATE SEQUENCE IF NOT EXISTS po_number_seq START WITH 1000;

-- Create function to generate unique PO number
CREATE OR REPLACE FUNCTION generate_po_number()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_po_number text;
BEGIN
  new_po_number := 'PO' || LPAD(nextval('po_number_seq')::text, 8, '0');
  RETURN new_po_number;
END;
$$;

-- Create trigger to auto-generate PO number on insert
CREATE OR REPLACE FUNCTION set_po_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.po_number IS NULL THEN
    NEW.po_number := generate_po_number();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_set_po_number ON public.shipments;
CREATE TRIGGER trigger_set_po_number
  BEFORE INSERT ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION set_po_number();