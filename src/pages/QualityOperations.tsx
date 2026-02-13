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

export default function QualityOperations() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [supplierName, setSupplierName] = useState<string>('');
  const { isReadonly } = useSectionStatus('quality-operations');
  const { isComplete } = useOnboardingComplete();

  const [files, setFiles] = useState<{
    qualityCerts: string[];
    industryCerts: string[];
    qualityManual: string[];
    testReports: string[];
    ppapDocs: string[];
    calibrationCerts: string[];
    exportLicense: string[];
    certificatesOrigin: string[];
  }>({
    qualityCerts: [],
    industryCerts: [],
    qualityManual: [],
    testReports: [],
    ppapDocs: [],
    calibrationCerts: [],
    exportLicense: [],
    certificatesOrigin: []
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
          .from('quality_operations')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading data:', error);
          return;
        }

        if (data) {
          setFiles({
            qualityCerts: data.quality_certs_docs || [],
            industryCerts: data.industry_certs_docs || [],
            qualityManual: data.quality_manual_docs || [],
            testReports: data.test_reports_docs || [],
            ppapDocs: data.ppap_docs || [],
            calibrationCerts: data.calibration_docs || [],
            exportLicense: data.export_license_docs || [],
            certificatesOrigin: data.certificates_origin_docs || []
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
    return files.qualityCerts.length > 0 &&
           files.industryCerts.length > 0 &&
           files.qualityManual.length > 0 &&
           files.testReports.length > 0 &&
           files.ppapDocs.length > 0 &&
           files.calibrationCerts.length > 0 &&
           files.exportLicense.length > 0 &&
           files.certificatesOrigin.length > 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('quality_operations')
        .upsert({
          user_id: user.id,
          quality_certs_docs: files.qualityCerts,
          industry_certs_docs: files.industryCerts,
          quality_manual_docs: files.qualityManual,
          test_reports_docs: files.testReports,
          ppap_docs: files.ppapDocs,
          calibration_docs: files.calibrationCerts,
          export_license_docs: files.exportLicense,
          certificates_origin_docs: files.certificatesOrigin
        });

      if (error) throw error;

      // Update section status
      await supabase
        .from('onboarding_sections')
        .upsert({
          user_id: user.id,
          section_id: 'quality-operations',
          status: 'submitted'
        }, {
          onConflict: 'user_id,section_id'
        });

      showNotification('Quality, Operations & Trade documents submitted successfully!', 'success');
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
          <h1 className="text-2xl font-semibold text-foreground">Quality, Operations & Trade</h1>
          <p className="text-muted-foreground mt-2">
            Upload quality certifications and operational documents
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-6">
            <SupabaseFileUpload
              label="Quality, Environment & Safety Certifications (ISO 9001, 14001, 45001)"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.qualityCerts}
              onFilesChange={handleFilesChange('qualityCerts')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Industry-Specific Certifications (e.g., CE, REACH, RoHS, AS9100, IATF 16949)"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.industryCerts}
              onFilesChange={handleFilesChange('industryCerts')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Supplier Quality Manual"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.qualityManual}
              onFilesChange={handleFilesChange('qualityManual')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Product Test Reports & Technical Data Sheets"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.testReports}
              onFilesChange={handleFilesChange('testReports')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Production Part Approval Process (PPAP) Docs"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.ppapDocs}
              onFilesChange={handleFilesChange('ppapDocs')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Calibration Certificates"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.calibrationCerts}
              onFilesChange={handleFilesChange('calibrationCerts')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Export License"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.exportLicense}
              onFilesChange={handleFilesChange('exportLicense')}
              disabled={isReadonly}
            />

            <SupabaseFileUpload
              label="Certificates of Origin (CO, EUR.1, etc.)"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              multiple
              value={files.certificatesOrigin}
              onFilesChange={handleFilesChange('certificatesOrigin')}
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