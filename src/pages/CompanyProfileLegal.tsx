import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SupabaseFileUpload } from '@/components/ui/supabase-file-upload';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '@/hooks/useNotification';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useSectionStatus } from '@/hooks/useSectionStatus';
import { useOnboardingComplete } from '@/hooks/useOnboardingComplete';
import { companyProfileLegalSchema, CompanyProfileLegalData } from '@/lib/validation-schemas';

export default function CompanyProfileLegal() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof CompanyProfileLegalData, string>>>({});
  const { isReadonly } = useSectionStatus('company-profile-legal');
  const { isComplete } = useOnboardingComplete();

  const [companyDetails, setCompanyDetails] = useState({
    companyName: '',
    registrationNumber: '',
    businessAddress: '',
    city: '',
    country: '',
    phoneNumber: '',
    email: '',
    website: '',
    industry: ''
  });

  const [files, setFiles] = useState<{
    incorporation: string[];
    articles: string[];
    licenses: string[];
  }>({
    incorporation: [],
    articles: [],
    licenses: []
  });

  // Load existing data
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('company_profile_legal')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading data:', error);
          return;
        }

        if (data) {
          setCompanyDetails({
            companyName: data.company_name || '',
            registrationNumber: data.registration_number || '',
            businessAddress: data.business_address || '',
            city: data.city || '',
            country: data.country || '',
            phoneNumber: data.phone_number || '',
            email: data.email || '',
            website: data.website || '',
            industry: data.industry || ''
          });

          setFiles({
            incorporation: data.incorporation_docs || [],
            articles: data.articles_docs || [],
            licenses: data.licenses_docs || []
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

  const handleInputChange = (field: keyof typeof companyDetails) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setCompanyDetails(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleFilesChange = (fieldName: keyof typeof files) => (filePaths: string[]) => {
    setFiles(prev => ({ ...prev, [fieldName]: filePaths }));
  };

  const isFormValid = () => {
    // Check that all required form fields are filled
    const hasRequiredFormData = companyDetails.companyName.trim() !== "" &&
                               companyDetails.registrationNumber.trim() !== "" &&
                               companyDetails.businessAddress.trim() !== "" &&
                               companyDetails.city.trim() !== "" &&
                               companyDetails.country.trim() !== "" &&
                               companyDetails.phoneNumber.trim() !== "" &&
                               companyDetails.email.trim() !== "" &&
                               companyDetails.industry.trim() !== "" &&
                               companyDetails.website.trim() !== "";
    
    // Check that all required documents are uploaded
    const hasAllRequiredDocs = files.incorporation.length > 0 &&
                              files.articles.length > 0 &&
                              files.licenses.length > 0;
    
    return hasRequiredFormData && hasAllRequiredDocs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Clear previous errors
    setValidationErrors({});

    // Validate form data
    const validation = companyProfileLegalSchema.safeParse(companyDetails);
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      const errorMap: Partial<Record<keyof CompanyProfileLegalData, string>> = {};
      Object.entries(errors).forEach(([key, messages]) => {
        if (messages && messages.length > 0) {
          errorMap[key as keyof CompanyProfileLegalData] = messages[0];
        }
      });
      setValidationErrors(errorMap);
      showNotification('Please fix the validation errors before submitting.', 'error');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('company_profile_legal')
        .upsert({
          user_id: user.id,
          company_name: companyDetails.companyName,
          registration_number: companyDetails.registrationNumber,
          business_address: companyDetails.businessAddress,
          city: companyDetails.city,
          country: companyDetails.country,
          phone_number: companyDetails.phoneNumber,
          email: companyDetails.email,
          website: companyDetails.website,
          industry: companyDetails.industry,
          incorporation_docs: files.incorporation,
          articles_docs: files.articles,
          licenses_docs: files.licenses
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      // Update section status
      await supabase
        .from('onboarding_sections')
        .upsert({
          user_id: user.id,
          section_id: 'company-profile-legal',
          status: 'submitted'
        }, {
          onConflict: 'user_id,section_id'
        });

      showNotification('Company Profile & Legal documents submitted successfully!', 'success');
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
          <h1 className="text-2xl font-semibold text-foreground">Company Profile & Legal</h1>
          <p className="text-muted-foreground mt-2">
            Upload your company registration and legal documents
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Company Details Section */}
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-foreground">Company Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input
                  id="companyName"
                  value={companyDetails.companyName}
                  onChange={handleInputChange('companyName')}
                  placeholder="Enter your company name"
                  className={validationErrors.companyName ? "border-destructive" : ""}
                  required
                  disabled={isReadonly}
                />
                {validationErrors.companyName && <p className="text-sm font-medium text-destructive">{validationErrors.companyName}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="registrationNumber">Registration Number *</Label>
                <Input
                  id="registrationNumber"
                  value={companyDetails.registrationNumber}
                  onChange={handleInputChange('registrationNumber')}
                  placeholder="Enter registration number"
                  className={validationErrors.registrationNumber ? "border-destructive" : ""}
                  required
                  disabled={isReadonly}
                />
                {validationErrors.registrationNumber && <p className="text-sm font-medium text-destructive">{validationErrors.registrationNumber}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="businessAddress">Business Address *</Label>
              <Textarea
                id="businessAddress"
                value={companyDetails.businessAddress}
                onChange={handleInputChange('businessAddress')}
                placeholder="Enter your complete business address"
                className={validationErrors.businessAddress ? "border-destructive" : ""}
                required
                disabled={isReadonly}
              />
              {validationErrors.businessAddress && <p className="text-sm font-medium text-destructive">{validationErrors.businessAddress}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  value={companyDetails.city}
                  onChange={handleInputChange('city')}
                  placeholder="Enter city"
                  className={validationErrors.city ? "border-destructive" : ""}
                  disabled={isReadonly}
                />
                {validationErrors.city && <p className="text-sm font-medium text-destructive">{validationErrors.city}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="country">Country *</Label>
                <Input
                  id="country"
                  value={companyDetails.country}
                  onChange={handleInputChange('country')}
                  placeholder="Enter country"
                  className={validationErrors.country ? "border-destructive" : ""}
                  disabled={isReadonly}
                />
                {validationErrors.country && <p className="text-sm font-medium text-destructive">{validationErrors.country}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number *</Label>
                <Input
                  id="phoneNumber"
                  value={companyDetails.phoneNumber}
                  onChange={handleInputChange('phoneNumber')}
                  placeholder="Enter phone number"
                  className={validationErrors.phoneNumber ? "border-destructive" : ""}
                  disabled={isReadonly}
                />
                {validationErrors.phoneNumber && <p className="text-sm font-medium text-destructive">{validationErrors.phoneNumber}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={companyDetails.email}
                  onChange={handleInputChange('email')}
                  placeholder="Enter email address"
                  className={validationErrors.email ? "border-destructive" : ""}
                  disabled={isReadonly}
                />
                {validationErrors.email && <p className="text-sm font-medium text-destructive">{validationErrors.email}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="website">Website *</Label>
                <Input
                  id="website"
                  value={companyDetails.website}
                  onChange={handleInputChange('website')}
                  placeholder="Enter website URL"
                  className={validationErrors.website ? "border-destructive" : ""}
                  disabled={isReadonly}
                />
                {validationErrors.website && <p className="text-sm font-medium text-destructive">{validationErrors.website}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="industry">Industry/Business Type *</Label>
                <Input
                  id="industry"
                  value={companyDetails.industry}
                  onChange={handleInputChange('industry')}
                  placeholder="Enter your industry"
                  className={validationErrors.industry ? "border-destructive" : ""}
                  disabled={isReadonly}
                />
                {validationErrors.industry && <p className="text-sm font-medium text-destructive">{validationErrors.industry}</p>}
              </div>
            </div>
          </div>

          {/* Documents Section */}
          <div className="space-y-6">
            <h2 className="text-lg font-medium text-foreground">Required Documents</h2>
            
            <SupabaseFileUpload
              label="Certificate of Incorporation / Business Registration"
              description="Please upload your official company registration document."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.incorporation}
              onFilesChange={handleFilesChange('incorporation')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Articles of Association"
              description="Or local equivalent founding document."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.articles}
              onFilesChange={handleFilesChange('articles')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Local Licenses & Permits"
              description="Upload all required permits for your regulated industry."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.licenses}
              onFilesChange={handleFilesChange('licenses')}
              disabled={isReadonly}
            />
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