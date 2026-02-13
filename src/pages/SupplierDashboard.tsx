import { useState, useEffect } from "react";
import { MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CopilotChat } from "@/components/CopilotChat";
import { ProfileOverviewCard } from "@/components/dashboard/ProfileOverviewCard";
import {
  MarketIntelligenceCard,
  type MarketIntelligenceSummary,
} from "@/components/dashboard/MarketIntelligenceCard";
import {
  ComplianceSnapshotCard,
  type ComplianceSummary,
} from "@/components/dashboard/ComplianceSnapshotCard";
import { WarehousingOverviewCard } from "@/components/dashboard/WarehousingOverviewCard";
import { FulfillmentCard } from "@/components/dashboard/FulfillmentCard";
import { SalesChannelsCard } from "@/components/dashboard/SalesChannelsCard";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type OnboardingStatus =
  | "approved"
  | "pending-review"
  | "action-required"
  | "in-progress";

interface DashboardData {
  companyName: string | null;
  industry: string | null;
  originCountry: string | null;
  onboardingStatus: OnboardingStatus;
}

const statusConfig: Record<
  OnboardingStatus,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  }
> = {
  approved: { label: "Approved", variant: "default" },
  "pending-review": { label: "Pending Review", variant: "secondary" },
  "action-required": { label: "Action Required", variant: "destructive" },
  "in-progress": { label: "US Market Entry – In Progress", variant: "outline" },
};

export default function SupplierDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [orbitLoading, setOrbitLoading] = useState(true);
  const [marketSummary, setMarketSummary] =
    useState<MarketIntelligenceSummary | null>(null);
  const [complianceSummary, setComplianceSummary] =
    useState<ComplianceSummary | null>(null);
  const [data, setData] = useState<DashboardData>({
    companyName: null,
    industry: null,
    originCountry: null,
    onboardingStatus: "in-progress",
  });

  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      try {
        const [profileResult, companyResult, sectionsResult] =
          await Promise.all([
            supabase
              .from("profiles")
              .select("company_name, country")
              .eq("user_id", user.id)
              .maybeSingle(),
            supabase
              .from("company_profile_legal")
              .select("industry, country")
              .eq("user_id", user.id)
              .maybeSingle(),
            supabase
              .from("onboarding_sections")
              .select("section_id, status")
              .eq("user_id", user.id),
          ]);

        const sections = sectionsResult.data || [];
        let onboardingStatus: OnboardingStatus = "in-progress";

        if (sections.length === 7) {
          const allVerified = sections.every((s) => s.status === "verified");
          const hasRecheck = sections.some((s) => s.status === "recheck");
          const hasPending = sections.some(
            (s) =>
              s.status === "submitted" || s.status === "under-verification",
          );

          if (allVerified) {
            onboardingStatus = "approved";
          } else if (hasRecheck) {
            onboardingStatus = "action-required";
          } else if (hasPending) {
            onboardingStatus = "pending-review";
          }
        }

        setData({
          companyName: profileResult.data?.company_name || null,
          industry: companyResult.data?.industry || null,
          originCountry:
            companyResult.data?.country || profileResult.data?.country || null,
          onboardingStatus,
        });
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchOrbit = async () => {
      setOrbitLoading(true);
      try {
        const { data: res, error } =
          await supabase.functions.invoke("orbit-dashboard");
        if (error) throw error;
        if (cancelled) return;

        setMarketSummary(res?.market ?? null);
        setComplianceSummary(res?.compliance ?? null);
      } catch (e) {
        console.error("Error fetching Orbit dashboard data:", e);
        if (!cancelled) {
          setMarketSummary(null);
          setComplianceSummary(null);
        }
      } finally {
        if (!cancelled) setOrbitLoading(false);
      }
    };

    fetchOrbit();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const { label, variant } = statusConfig[data.onboardingStatus];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-primary px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {loading ? (
              <Skeleton className="h-8 w-48 bg-primary-foreground/20" />
            ) : (
              <h1 className="text-2xl font-semibold text-primary-foreground">
                {data.companyName || "Welcome"}
              </h1>
            )}
            {!loading && (
              <Badge
                variant={variant}
                className="bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30"
              >
                {label}
              </Badge>
            )}
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setChatOpen(true)}
            aria-label="Open Copilot Chat"
            className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
          >
            <MessageSquare className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Profile Overview - Full Width */}
          <div className="lg:col-span-2">
            <ProfileOverviewCard />
          </div>

          {/* Market Intelligence Snapshot */}
          <MarketIntelligenceCard loading={orbitLoading} data={marketSummary} />

          {/* Compliance Snapshot */}
          <ComplianceSnapshotCard
            loading={orbitLoading}
            data={complianceSummary}
          />

          {/* Warehousing Overview */}
          <WarehousingOverviewCard />

          {/* Fulfillment Performance */}
          <FulfillmentCard />

          {/* Sales Channels - Full Width */}
          <div className="lg:col-span-2">
            <SalesChannelsCard />
          </div>
        </div>
      </main>

      {/* Copilot Chat Slide-over */}
      <CopilotChat open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
}
