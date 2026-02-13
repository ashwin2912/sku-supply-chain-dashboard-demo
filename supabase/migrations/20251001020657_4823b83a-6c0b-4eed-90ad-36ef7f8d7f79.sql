-- Create storage_vendors table
CREATE TABLE public.storage_vendors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.storage_vendors ENABLE ROW LEVEL SECURITY;

-- Create policies for admin and staff access
CREATE POLICY "Admins and staff can view all storage vendors"
ON public.storage_vendors
FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_staff_permission(auth.uid(), 'any')
);

CREATE POLICY "Admins and staff can insert storage vendors"
ON public.storage_vendors
FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_staff_permission(auth.uid(), 'any')
);

CREATE POLICY "Admins and staff can update storage vendors"
ON public.storage_vendors
FOR UPDATE
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_staff_permission(auth.uid(), 'any')
);

CREATE POLICY "Admins and staff can delete storage vendors"
ON public.storage_vendors
FOR DELETE
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_staff_permission(auth.uid(), 'any')
);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_storage_vendors_updated_at
BEFORE UPDATE ON public.storage_vendors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();