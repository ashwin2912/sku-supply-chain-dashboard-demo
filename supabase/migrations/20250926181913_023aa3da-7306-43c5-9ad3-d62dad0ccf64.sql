-- Create policy to allow admins to view all documents in onboarding-documents bucket
CREATE POLICY "Admins can view all onboarding documents" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'onboarding-documents' AND 
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Create policy to allow admins to create signed URLs for all documents
CREATE POLICY "Admins can access all onboarding documents for signed URLs" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'onboarding-documents' AND 
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);