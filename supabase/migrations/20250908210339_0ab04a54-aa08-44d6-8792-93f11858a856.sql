-- Create storage buckets for document uploads
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('onboarding-documents', 'onboarding-documents', false);

-- Create table for tracking onboarding section status
CREATE TABLE public.onboarding_sections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  section_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'under-verification', 'verified', 'recheck')),
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, section_id)
);

-- Create table for company profile and legal data
CREATE TABLE public.company_profile_legal (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  company_name TEXT,
  registration_number TEXT,
  business_address TEXT,
  city TEXT,
  country TEXT,
  phone_number TEXT,
  email TEXT,
  website TEXT,
  industry TEXT,
  incorporation_docs TEXT[], -- Array of file paths
  articles_docs TEXT[],
  licenses_docs TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create table for financial and tax details
CREATE TABLE public.financial_tax_details (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tax_id TEXT,
  bank_info TEXT,
  tax_residency_docs TEXT[],
  withholding_tax_docs TEXT[],
  financial_statements_docs TEXT[],
  creditworthiness_docs TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create table for ownership disclosures
CREATE TABLE public.ownership_disclosures (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ubo_docs TEXT[],
  litigation_docs TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create table for quality operations
CREATE TABLE public.quality_operations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  quality_certs_docs TEXT[],
  industry_certs_docs TEXT[],
  quality_manual_docs TEXT[],
  test_reports_docs TEXT[],
  ppap_docs TEXT[],
  calibration_docs TEXT[],
  export_license_docs TEXT[],
  certificates_origin_docs TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create table for compliance ESG
CREATE TABLE public.compliance_esg (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  anti_bribery_docs TEXT[],
  conflict_minerals_docs TEXT[],
  data_protection_docs TEXT[],
  csr_policies_docs TEXT[],
  environmental_permits_docs TEXT[],
  human_rights_docs TEXT[],
  carbon_footprint_docs TEXT[],
  safety_data_docs TEXT[],
  worker_safety_docs TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create table for insurance
CREATE TABLE public.insurance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  general_liability_docs TEXT[],
  professional_indemnity_docs TEXT[],
  cyber_liability_docs TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create table for agreements and pricing
CREATE TABLE public.agreements_pricing (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nda_docs TEXT[],
  framework_docs TEXT[],
  sla_docs TEXT[],
  pricing_docs TEXT[],
  delivery_terms TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS on all tables
ALTER TABLE public.onboarding_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_profile_legal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_tax_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ownership_disclosures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quality_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_esg ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreements_pricing ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for onboarding_sections
CREATE POLICY "Users can view their own onboarding sections" 
ON public.onboarding_sections 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own onboarding sections" 
ON public.onboarding_sections 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own onboarding sections" 
ON public.onboarding_sections 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for company_profile_legal
CREATE POLICY "Users can view their own company profile" 
ON public.company_profile_legal 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own company profile" 
ON public.company_profile_legal 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own company profile" 
ON public.company_profile_legal 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for financial_tax_details
CREATE POLICY "Users can view their own financial details" 
ON public.financial_tax_details 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own financial details" 
ON public.financial_tax_details 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own financial details" 
ON public.financial_tax_details 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for ownership_disclosures
CREATE POLICY "Users can view their own ownership disclosures" 
ON public.ownership_disclosures 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ownership disclosures" 
ON public.ownership_disclosures 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ownership disclosures" 
ON public.ownership_disclosures 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for quality_operations
CREATE POLICY "Users can view their own quality operations" 
ON public.quality_operations 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own quality operations" 
ON public.quality_operations 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own quality operations" 
ON public.quality_operations 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for compliance_esg
CREATE POLICY "Users can view their own compliance ESG" 
ON public.compliance_esg 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own compliance ESG" 
ON public.compliance_esg 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own compliance ESG" 
ON public.compliance_esg 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for insurance
CREATE POLICY "Users can view their own insurance" 
ON public.insurance 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own insurance" 
ON public.insurance 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own insurance" 
ON public.insurance 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for agreements_pricing
CREATE POLICY "Users can view their own agreements pricing" 
ON public.agreements_pricing 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agreements pricing" 
ON public.agreements_pricing 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agreements pricing" 
ON public.agreements_pricing 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create storage policies for document uploads
CREATE POLICY "Users can view their own documents" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'onboarding-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload their own documents" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'onboarding-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own documents" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'onboarding-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own documents" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'onboarding-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create triggers for updating timestamps
CREATE TRIGGER update_onboarding_sections_updated_at
  BEFORE UPDATE ON public.onboarding_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_company_profile_legal_updated_at
  BEFORE UPDATE ON public.company_profile_legal
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_financial_tax_details_updated_at
  BEFORE UPDATE ON public.financial_tax_details
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ownership_disclosures_updated_at
  BEFORE UPDATE ON public.ownership_disclosures
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_quality_operations_updated_at
  BEFORE UPDATE ON public.quality_operations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_compliance_esg_updated_at
  BEFORE UPDATE ON public.compliance_esg
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_insurance_updated_at
  BEFORE UPDATE ON public.insurance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_agreements_pricing_updated_at
  BEFORE UPDATE ON public.agreements_pricing
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();