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

export default function Insurance() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [supplierName, setSupplierName] = useState<string>('');
  const { isReadonly } = useSectionStatus('insurance');
  const { isComplete } = useOnboardingComplete();

  const [files, setFiles] = useState<{
    generalLiability: string[];
    professionalIndemnity: string[];
    cyberLiability: string[];
  }>({
    generalLiability: [],
    professionalIndemnity: [],
    cyberLiability: []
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
          .from('insurance')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading data:', error);
          return;
        }

        if (data) {
          setFiles({
            generalLiability: data.general_liability_docs || [],
            professionalIndemnity: data.professional_indemnity_docs || [],
            cyberLiability: data.cyber_liability_docs || []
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
    return files.generalLiability.length > 0 &&
           files.professionalIndemnity.length > 0 &&
           files.cyberLiability.length > 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('insurance')
        .upsert({
          user_id: user.id,
          general_liability_docs: files.generalLiability,
          professional_indemnity_docs: files.professionalIndemnity,
          cyber_liability_docs: files.cyberLiability
        });

      if (error) throw error;

      // Update section status
      await supabase
        .from('onboarding_sections')
        .upsert({
          user_id: user.id,
          section_id: 'insurance',
          status: 'submitted'
        }, {
          onConflict: 'user_id,section_id'
        });

      showNotification('Insurance documents submitted successfully!', 'success');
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
          <h1 className="text-2xl font-semibold text-foreground">Insurance</h1>
          <p className="text-muted-foreground mt-2">
            Upload your insurance certificates and coverage documentation
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-6">
            <SupabaseFileUpload
              label="Certificate of Insurance (General & Product Liability)"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.generalLiability}
              onFilesChange={handleFilesChange('generalLiability')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="General_Liability_Insurance"
            />

            <SupabaseFileUpload
              label="Professional Indemnity Insurance"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.professionalIndemnity}
              onFilesChange={handleFilesChange('professionalIndemnity')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Professional_Indemnity_Insurance"
            />

            <SupabaseFileUpload
              label="Cyber Liability Insurance"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.cyberLiability}
              onFilesChange={handleFilesChange('cyberLiability')}
              disabled={isReadonly}
              supplierName={supplierName}
              documentCategory="Cyber_Liability_Insurance"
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