import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SupabaseFileUpload } from '@/components/ui/supabase-file-upload';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '@/hooks/useNotification';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useSectionStatus } from '@/hooks/useSectionStatus';
import { useOnboardingComplete } from '@/hooks/useOnboardingComplete';
import { agreementsPricingSchema, AgreementsPricingData } from '@/lib/validation-schemas';

export default function AgreementsPricing() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [supplierName, setSupplierName] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof AgreementsPricingData, string>>>({});
  const { isReadonly } = useSectionStatus('agreements-pricing');
  const { isComplete } = useOnboardingComplete();

  const [formData, setFormData] = useState({
    deliveryTerms: ''
  });

  const [files, setFiles] = useState<{
    nda: string[];
    masterAgreement: string[];
    sla: string[];
    pricing: string[];
  }>({
    nda: [],
    masterAgreement: [],
    sla: [],
    pricing: []
  });

  // Load existing data
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;

      try {
        // Fetch supplier profile to get company name
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('company_name')
          .eq('user_id', user.id)
          .maybeSingle();

        if (profileError) {
          console.error('Error loading profile:', profileError);
        } else if (profileData) {
          setSupplierName(profileData.company_name || '');
        }

        const { data, error } = await supabase
          .from('agreements_pricing')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading data:', error);
          return;
        }

        if (data) {
          setFormData({
            deliveryTerms: data.delivery_terms || ''
          });

          setFiles({
            nda: data.nda_docs || [],
            masterAgreement: data.framework_docs || [],
            sla: data.sla_docs || [],
            pricing: data.pricing_docs || []
          });
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setInitialLoad(false);
      }
    };

    loadData();
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFilesChange = (fieldName: keyof typeof files) => (filePaths: string[]) => {
    setFiles(prev => ({ ...prev, [fieldName]: filePaths }));
  };

  const isFormValid = () => {
    // All file upload fields are mandatory
    return files.nda.length > 0 &&
           files.masterAgreement.length > 0 &&
           files.sla.length > 0 &&
           files.pricing.length > 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Clear previous errors
    setValidationErrors({});

    // Validate form data
    const validation = agreementsPricingSchema.safeParse(formData);
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      const errorMap: Partial<Record<keyof AgreementsPricingData, string>> = {};
      Object.entries(errors).forEach(([key, messages]) => {
        if (messages && messages.length > 0) {
          errorMap[key as keyof AgreementsPricingData] = messages[0];
        }
      });
      setValidationErrors(errorMap);
      showNotification('Please fix the validation errors before submitting.', 'error');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('agreements_pricing')
        .upsert({
          user_id: user.id,
          delivery_terms: formData.deliveryTerms,
          nda_docs: files.nda,
          framework_docs: files.masterAgreement,
          sla_docs: files.sla,
          pricing_docs: files.pricing
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      // Update section status
      await supabase
        .from('onboarding_sections')
        .upsert({
          user_id: user.id,
          section_id: 'agreements-pricing',
          status: 'submitted'
        }, {
          onConflict: 'user_id,section_id'
        });

      showNotification('Agreements & Pricing submitted successfully!', 'success');
      navigate('/');
    } catch (error) {
      console.error('Error saving data:', error);
      showNotification('Failed to save data. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Button 
            variant="ghost" 
            className="mb-4 p-0 h-auto hover:bg-transparent"
            onClick={() => navigate(isComplete ? '/supplier-dashboard' : '/')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {isComplete ? 'Back to Home' : 'Back to Onboarding'}
          </Button>
          <h1 className="text-2xl font-semibold text-foreground">Agreements & Pricing</h1>
          <p className="text-muted-foreground mt-2">
            Upload agreements and provide pricing information
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-6">
            <SupabaseFileUpload
              label="Signed NDA / Confidentiality Agreement"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.nda}
              onFilesChange={handleFilesChange('nda')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="NDA_Confidentiality_Agreement"
            />

            <SupabaseFileUpload
              label="Framework / Master Services Agreement"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.masterAgreement}
              onFilesChange={handleFilesChange('masterAgreement')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Framework_Master_Agreement"
            />

            <SupabaseFileUpload
              label="Service Level Agreements (SLAs)"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.sla}
              onFilesChange={handleFilesChange('sla')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Service_Level_Agreements"
            />

            <SupabaseFileUpload
              label="Pricing & Rate Cards"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xlsx,.xls"
              multiple
              value={files.pricing}
              onFilesChange={handleFilesChange('pricing')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Pricing_Rate_Cards"
            />

            <div className="space-y-2">
              <Label htmlFor="deliveryTerms">Delivery Terms (Incoterms 2020)</Label>
              <Input
                id="deliveryTerms"
                name="deliveryTerms"
                placeholder="e.g., FOB, CIF, DDP"
                value={formData.deliveryTerms}
                onChange={handleInputChange}
                className={validationErrors.deliveryTerms ? "border-destructive" : ""}
                disabled={isReadonly}
              />
              {validationErrors.deliveryTerms && <p className="text-sm font-medium text-destructive">{validationErrors.deliveryTerms}</p>}
            </div>
          </div>

          <div className="pt-4">
            <Button 
              type="submit" 
              className="w-full"
              disabled={!isFormValid() || loading || initialLoad || isReadonly}
            >
              {isReadonly ? 'Section Approved' : loading ? 'Saving...' : 'Save & Submit for Verification'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}