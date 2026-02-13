-- Create shipments table
CREATE TABLE public.shipments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tracking_number TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

-- Create policies for suppliers to manage their shipments
CREATE POLICY "Users can view their own shipments"
ON public.shipments
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own shipments"
ON public.shipments
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own shipments"
ON public.shipments
FOR UPDATE
USING (auth.uid() = user_id);

-- Create policies for admin and staff to view all shipments
CREATE POLICY "Admin and staff can view all shipments"
ON public.shipments
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_staff_permission(auth.uid(), 'any'::text));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_shipments_updated_at
BEFORE UPDATE ON public.shipments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();