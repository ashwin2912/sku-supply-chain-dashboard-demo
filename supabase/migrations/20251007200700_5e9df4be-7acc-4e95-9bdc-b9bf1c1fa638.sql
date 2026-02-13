-- Fix search_path for security
CREATE OR REPLACE FUNCTION generate_po_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_po_number text;
BEGIN
  new_po_number := 'PO' || LPAD(nextval('po_number_seq')::text, 8, '0');
  RETURN new_po_number;
END;
$$;

CREATE OR REPLACE FUNCTION set_po_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.po_number IS NULL THEN
    NEW.po_number := generate_po_number();
  END IF;
  RETURN NEW;
END;
$$;