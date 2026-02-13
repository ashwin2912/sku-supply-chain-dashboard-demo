import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SupabaseFileUpload } from '@/components/ui/supabase-file-upload';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '@/hooks/useNotification';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useSectionStatus } from '@/hooks/useSectionStatus';
import { useOnboardingComplete } from '@/hooks/useOnboardingComplete';

export default function ComplianceESG() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [supplierName, setSupplierName] = useState<string>('');
  const { isReadonly } = useSectionStatus('compliance-esg');
  const { isComplete } = useOnboardingComplete();

  const [files, setFiles] = useState<{
    antiBribery: string[];
    conflictMinerals: string[];
    dataProtection: string[];
    csrPolicies: string[];
    environmentalPermits: string[];
    humanRights: string[];
    carbonFootprint: string[];
    safetyDataSheets: string[];
    workerSafety: string[];
  }>({
    antiBribery: [],
    conflictMinerals: [],
    dataProtection: [],
    csrPolicies: [],
    environmentalPermits: [],
    humanRights: [],
    carbonFootprint: [],
    safetyDataSheets: [],
    workerSafety: []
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
          .from('compliance_esg')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading data:', error);
          return;
        }

        if (data) {
          setFiles({
            antiBribery: data.anti_bribery_docs || [],
            conflictMinerals: data.conflict_minerals_docs || [],
            dataProtection: data.data_protection_docs || [],
            csrPolicies: data.csr_policies_docs || [],
            environmentalPermits: data.environmental_permits_docs || [],
            humanRights: data.human_rights_docs || [],
            carbonFootprint: data.carbon_footprint_docs || [],
            safetyDataSheets: data.safety_data_docs || [],
            workerSafety: data.worker_safety_docs || []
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

  const handleFilesChange = (fieldName: keyof typeof files) => (filePaths: string[]) => {
    setFiles(prev => ({ ...prev, [fieldName]: filePaths }));
  };

  const isFormValid = () => {
    // All file upload fields are mandatory
    return files.antiBribery.length > 0 &&
           files.conflictMinerals.length > 0 &&
           files.dataProtection.length > 0 &&
           files.csrPolicies.length > 0 &&
           files.environmentalPermits.length > 0 &&
           files.humanRights.length > 0 &&
           files.carbonFootprint.length > 0 &&
           files.safetyDataSheets.length > 0 &&
           files.workerSafety.length > 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('compliance_esg')
        .upsert({
          user_id: user.id,
          anti_bribery_docs: files.antiBribery,
          conflict_minerals_docs: files.conflictMinerals,
          data_protection_docs: files.dataProtection,
          csr_policies_docs: files.csrPolicies,
          environmental_permits_docs: files.environmentalPermits,
          human_rights_docs: files.humanRights,
          carbon_footprint_docs: files.carbonFootprint,
          safety_data_docs: files.safetyDataSheets,
          worker_safety_docs: files.workerSafety
        });

      if (error) throw error;

      // Update section status
      await supabase
        .from('onboarding_sections')
        .upsert({
          user_id: user.id,
          section_id: 'compliance-esg',
          status: 'submitted'
        }, {
          onConflict: 'user_id,section_id'
        });

      showNotification('Compliance, ESG & Safety documents submitted successfully!', 'success');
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
          <h1 className="text-2xl font-semibold text-foreground">Compliance, ESG & Safety</h1>
          <p className="text-muted-foreground mt-2">
            Upload compliance and ESG documentation
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-6">
            <SupabaseFileUpload
              label="Anti-bribery & Corruption Declaration"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.antiBribery}
              onFilesChange={handleFilesChange('antiBribery')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Conflict Minerals Declaration"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.conflictMinerals}
              onFilesChange={handleFilesChange('conflictMinerals')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Data Protection Compliance (GDPR or Local Law)"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.dataProtection}
              onFilesChange={handleFilesChange('dataProtection')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="CSR / ESG Policies"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.csrPolicies}
              onFilesChange={handleFilesChange('csrPolicies')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Environmental Permits"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.environmentalPermits}
              onFilesChange={handleFilesChange('environmentalPermits')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Modern Slavery / Human Rights Compliance Statement"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.humanRights}
              onFilesChange={handleFilesChange('humanRights')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Carbon Footprint Reporting"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.carbonFootprint}
              onFilesChange={handleFilesChange('carbonFootprint')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Safety Data Sheets (SDS) for hazardous materials"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.safetyDataSheets}
              onFilesChange={handleFilesChange('safetyDataSheets')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Worker Safety Certification"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.workerSafety}
              onFilesChange={handleFilesChange('workerSafety')}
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