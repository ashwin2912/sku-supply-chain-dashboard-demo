-- Allow suppliers to view their assigned storage vendor
CREATE POLICY "Suppliers can view their assigned vendor"
ON public.storage_vendors
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.assigned_vendor_id = storage_vendors.id
  )
);