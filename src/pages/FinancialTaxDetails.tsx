import React, { useState, useEffect } from 'react';
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SupabaseFileUpload } from "@/components/ui/supabase-file-upload";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useNotification } from "@/hooks/useNotification";
import { supabase } from "@/integrations/supabase/client";
import { useSectionStatus } from '@/hooks/useSectionStatus';
import { useOnboardingComplete } from '@/hooks/useOnboardingComplete';
import { financialTaxDetailsSchema, FinancialTaxDetailsData } from '@/lib/validation-schemas';

export default function FinancialTaxDetails() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [supplierName, setSupplierName] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof FinancialTaxDetailsData, string>>>({});
  const { isReadonly } = useSectionStatus('financial-tax-details');
  const { isComplete } = useOnboardingComplete();

  const [formData, setFormData] = useState({
    taxId: "",
    bankInfo: "",
  });

  const [files, setFiles] = useState<{
    taxResidency: string[];
    withholdingTax: string[];
    financialStatements: string[];
    creditworthiness: string[];
  }>({
    taxResidency: [],
    withholdingTax: [],
    financialStatements: [],
    creditworthiness: []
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
          .from('financial_tax_details')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading data:', error);
          return;
        }

        if (data) {
          setFormData({
            taxId: data.tax_id || '',
            bankInfo: data.bank_info || '',
          });

          setFiles({
            taxResidency: data.tax_residency_docs || [],
            withholdingTax: data.withholding_tax_docs || [],
            financialStatements: data.financial_statements_docs || [],
            creditworthiness: data.creditworthiness_docs || []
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

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFilesChange = (field: keyof typeof files) => (filePaths: string[]) => {
    setFiles(prev => ({ ...prev, [field]: filePaths }));
  };

  const isFormValid = () => {
    // All file upload fields are mandatory
    const hasAllRequiredDocs = files.taxResidency.length > 0 &&
                              files.withholdingTax.length > 0 &&
                              files.financialStatements.length > 0 &&
                              files.creditworthiness.length > 0;
    
    return hasAllRequiredDocs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Clear previous errors
    setValidationErrors({});

    // Validate form data
    const validation = financialTaxDetailsSchema.safeParse(formData);
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      const errorMap: Partial<Record<keyof FinancialTaxDetailsData, string>> = {};
      Object.entries(errors).forEach(([key, messages]) => {
        if (messages && messages.length > 0) {
          errorMap[key as keyof FinancialTaxDetailsData] = messages[0];
        }
      });
      setValidationErrors(errorMap);
      showNotification('Please fix the validation errors before submitting.', 'error');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('financial_tax_details')
        .upsert({
          user_id: user.id,
          tax_id: formData.taxId,
          bank_info: formData.bankInfo,
          tax_residency_docs: files.taxResidency,
          withholding_tax_docs: files.withholdingTax,
          financial_statements_docs: files.financialStatements,
          creditworthiness_docs: files.creditworthiness
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      // Update section status
      await supabase
        .from('onboarding_sections')
        .upsert({
          user_id: user.id,
          section_id: 'financial-tax-details',
          status: 'submitted'
        }, {
          onConflict: 'user_id,section_id'
        });

      showNotification('Financial & Tax Details submitted successfully!', 'success');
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
          <h1 className="text-2xl font-semibold text-foreground">Financial & Tax Details</h1>
          <p className="text-muted-foreground mt-2">
            Provide your financial and tax information for compliance verification
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Text Input Fields */}
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="taxId">Local Tax Identification Number</Label>
              <Input
                id="taxId"
                placeholder="Enter your GST, VAT, RFC, or equivalent ID"
                value={formData.taxId}
                onChange={(e) => handleInputChange("taxId", e.target.value)}
                className={validationErrors.taxId ? "border-destructive" : ""}
                disabled={isReadonly}
              />
              {validationErrors.taxId && <p className="text-sm font-medium text-destructive">{validationErrors.taxId}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bankInfo">Bank Information (IBAN/SWIFT Code)</Label>
              <Input
                id="bankInfo"
                placeholder="Enter your international bank identifier for payments"
                value={formData.bankInfo}
                onChange={(e) => handleInputChange("bankInfo", e.target.value)}
                className={validationErrors.bankInfo ? "border-destructive" : ""}
                disabled={isReadonly}
              />
              {validationErrors.bankInfo && <p className="text-sm font-medium text-destructive">{validationErrors.bankInfo}</p>}
            </div>
          </div>

          {/* File Upload Fields */}
          <div className="space-y-8">
            <SupabaseFileUpload
              label="Local Tax Residency Certificate"
              description="Upload to claim tax treaty benefits."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.taxResidency}
              onFilesChange={handleFilesChange("taxResidency")}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Tax_Residency_Certificate"
            />

            <SupabaseFileUpload
              label="Withholding Tax Declaration"
              description="Required to prevent double taxation."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.withholdingTax}
              onFilesChange={handleFilesChange("withholdingTax")}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Withholding_Tax_Declaration"
            />

            <SupabaseFileUpload
              label="Audited Financial Statements (Last 2-3 years)"
              description="Please upload your complete, audited financial statements."
              accept=".pdf,.doc,.docx"
              multiple
              value={files.financialStatements}
              onFilesChange={handleFilesChange("financialStatements")}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Financial_Statements"
            />

            <SupabaseFileUpload
              label="Creditworthiness Report"
              description="From a recognized global source like D&B, Experian, or Coface."
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.creditworthiness}
              onFilesChange={handleFilesChange("creditworthiness")}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Creditworthiness_Report"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-6 border-t">
            <Button 
              type="submit"
              disabled={!isFormValid() || loading || initialLoad || isReadonly}
              className="w-full"
              size="lg"
            >
              {isReadonly ? 'Section Approved' : loading ? 'Saving...' : 'Save & Submit for Verification'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}