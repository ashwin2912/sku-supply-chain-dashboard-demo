import { Building2, DollarSign, Users, Settings, Shield, Umbrella, Handshake, LogOut } from "lucide-react";
import { OnboardingCard } from "@/components/onboarding-card";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

type OnboardingSection = {
  id: string;
  title: string;
  icon: React.ForwardRefExoticComponent<Omit<any, "ref"> & React.RefAttributes<SVGSVGElement>>;
  status: 'pending' | 'submitted' | 'under-verification' | 'verified' | 'recheck';
  subtitle?: string;
};

// Initial state - all sections as "pending" (not started)
const getInitialSections = (): OnboardingSection[] => [
  {
    id: "company-profile",
    title: "Company Profile & Legal",
    icon: Building2,
    status: "pending" as const,
  },
  {
    id: "financial-tax",
    title: "Financial & Tax Details", 
    icon: DollarSign,
    status: "pending" as const,
  },
  {
    id: "ownership-disclosures",
    title: "Ownership & Disclosures",
    icon: Users,
    status: "pending" as const,
  },
  {
    id: "quality-operations",
    title: "Quality, Operations & Trade",
    icon: Settings,
    status: "pending" as const,
  },
  {
    id: "compliance-esg",
    title: "Compliance, ESG & Safety",
    icon: Shield,
    status: "pending" as const,
  },
  {
    id: "insurance",
    title: "Insurance",
    icon: Umbrella,
    status: "pending" as const,
  },
  {
    id: "agreements-pricing",
    title: "Agreements & Pricing",
    icon: Handshake,
    status: "pending" as const,
  },
];

// In-progress state - mixed statuses to demonstrate all possible states
const getInProgressSections = () => [
  {
    id: "company-profile",
    title: "Company Profile & Legal",
    icon: Building2,
    status: "verified" as const,
  },
  {
    id: "financial-tax",
    title: "Financial & Tax Details", 
    icon: DollarSign,
    status: "recheck" as const,
    subtitle: "Name on your PAN card does not match with the applicant's name."
  },
  {
    id: "ownership-disclosures",
    title: "Ownership & Disclosures",
    icon: Users,
    status: "submitted" as const,
  },
  {
    id: "quality-operations",
    title: "Quality, Operations & Trade",
    icon: Settings,
    status: "under-verification" as const,
  },
  {
    id: "compliance-esg",
    title: "Compliance, ESG & Safety",
    icon: Shield,
    status: "verified" as const,
  },
  {
    id: "insurance",
    title: "Insurance",
    icon: Umbrella,
    status: "pending" as const,
  },
  {
    id: "agreements-pricing",
    title: "Agreements & Pricing",
    icon: Handshake,
    status: "verified" as const,
  },
];

export default function OnboardingDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [onboardingSections, setOnboardingSections] = useState(getInitialSections());
  const [loading, setLoading] = useState(true);
  const [companyName, setCompanyName] = useState<string>('');
  
  // Load real onboarding data and set up real-time updates
  useEffect(() => {
    const loadOnboardingData = async () => {
      if (!user) return;

      try {
        // Get section statuses
        const { data: sectionStatuses } = await supabase
          .from('onboarding_sections')
          .select('section_id, status, error_message')
          .eq('user_id', user.id);

        // Get user profile data to fetch company name
        const { data: profile } = await supabase
          .from('profiles')
          .select('company_name')
          .eq('user_id', user.id)
          .single();

        if (profile?.company_name) {
          setCompanyName(profile.company_name);
        }

        updateSectionsWithStatus(sectionStatuses || []);

        // Check if user wants to view dashboard explicitly (bypass redirect)
        const urlParams = new URLSearchParams(window.location.search);
        const viewDashboard = urlParams.get('view') === 'dashboard';

        // Check if all sections are approved and redirect to landing page
        const requiredSections = [
          "company-profile-legal",
          "financial-tax-details", 
          "ownership-disclosures",
          "quality-operations",
          "compliance-esg",
          "insurance",
          "agreements-pricing"
        ];

        if (sectionStatuses && sectionStatuses.length > 0 && !viewDashboard) {
          const allApproved = requiredSections.every(sectionId => {
            const section = sectionStatuses.find(s => s.section_id === sectionId);
            return section && section.status === 'verified';
          });

          if (allApproved && sectionStatuses.length >= requiredSections.length) {
            navigate('/supplier-dashboard');
            return;
          }
        }
      } catch (error) {
        console.error('Error loading onboarding data:', error);
      } finally {
        setLoading(false);
      }
    };

    const updateSectionsWithStatus = (sectionStatuses: any[]) => {
      // Create status map
      const statusMap = new Map(
        sectionStatuses.map(item => [item.section_id, { status: item.status, error_message: item.error_message }])
      );

      // Define section base structure with correct IDs that match admin panel
      const sections = [
        { id: "company-profile-legal", title: "Company Profile & Legal", icon: Building2 },
        { id: "financial-tax-details", title: "Financial & Tax Details", icon: DollarSign },
        { id: "ownership-disclosures", title: "Ownership & Disclosures", icon: Users },
        { id: "quality-operations", title: "Quality, Operations & Trade", icon: Settings },
        { id: "compliance-esg", title: "Compliance, ESG & Safety", icon: Shield },
        { id: "insurance", title: "Insurance", icon: Umbrella },
        { id: "agreements-pricing", title: "Agreements & Pricing", icon: Handshake },
      ];

      // Update sections with real status
      const updatedSections = sections.map(section => {
        const statusInfo = statusMap.get(section.id);
        return {
          ...section,
          status: (statusInfo?.status || 'pending') as 'pending' | 'submitted' | 'under-verification' | 'verified' | 'recheck',
          subtitle: statusInfo?.error_message || undefined
        };
      });

      setOnboardingSections(updatedSections);
    };

    if (user) {
      loadOnboardingData();

      // Set up real-time subscription for onboarding section changes
      const channel = supabase
        .channel('onboarding-sections-changes')
        .on(
          'postgres_changes',
          {
            event: '*', // Listen to all changes (INSERT, UPDATE, DELETE)
            schema: 'public',
            table: 'onboarding_sections',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Onboarding section changed:', payload);
            // Reload data when changes occur
            loadOnboardingData();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleSectionClick = (sectionId: string) => {
    // Map section IDs to correct routes
    const routeMap: { [key: string]: string } = {
      "company-profile-legal": "company-profile",
      "financial-tax-details": "financial-tax",
      "ownership-disclosures": "ownership-disclosures",
      "quality-operations": "quality-operations",
      "compliance-esg": "compliance-esg",
      "insurance": "insurance",
      "agreements-pricing": "agreements-pricing"
    };
    
    const route = routeMap[sectionId] || sectionId;
    navigate(`/onboarding/${route}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-semibold text-foreground">Supplier Onboarding</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Welcome, {companyName || user?.email}
              </span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSignOut}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
          <p className="text-muted-foreground">
            Complete all sections below to become an approved supplier
          </p>
        </div>

        <div className="space-y-3">
          {onboardingSections.map((section) => (
            <OnboardingCard
              key={section.id}
              title={section.title}
              icon={section.icon}
              status={section.status}
              subtitle={section.subtitle}
              onClick={() => handleSectionClick(section.id)}
            />
          ))}
        </div>


        <div className="mt-8 p-4 bg-muted/50 rounded-lg">
          <p className="text-sm text-muted-foreground text-center">
            Need help? Contact our supplier support team at{" "}
            <a href="mailto:support@company.com" className="text-primary hover:underline">
              support@company.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}