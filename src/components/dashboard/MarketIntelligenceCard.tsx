import { ArrowRight, TrendingUp, Users, MapPin, DollarSign, BarChart3, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { USHeatmap } from "./USHeatmap";
import { Skeleton } from "@/components/ui/skeleton";

type DemandLevel = "low" | "medium" | "high";

export type MarketIntelligenceSummary = {
  targetAudience: {
    ageRange: string;
    incomeLevel: string;
    interests: string[];
  };
  geographicDemand: Array<{ state: string; level: DemandLevel }>;
  marketSummary: {
    tam: string;
    growthRate: string;
    competitionDensity: string;
  };
};

// Hardcoded dummy data for market intelligence
const marketData = {
  targetAudience: {
    ageRange: "25–44",
    incomeLevel: "Middle to Upper-Middle",
    interests: ["Sustainable Products", "Health & Wellness", "Home Goods"],
  },
  geographicDemand: [
    { state: "CA", level: "high" as const },
    { state: "TX", level: "high" as const },
    { state: "NY", level: "medium" as const },
    { state: "FL", level: "medium" as const },
    { state: "WA", level: "high" as const },
    { state: "CO", level: "medium" as const },
    { state: "AZ", level: "medium" as const },
    { state: "IL", level: "low" as const },
    { state: "GA", level: "low" as const },
  ],
  marketSummary: {
    tam: "$4.2B",
    growthRate: "12.5%",
    competitionDensity: "Moderate",
  },
};

export function MarketIntelligenceCard({
  data,
  loading,
}: {
  data?: MarketIntelligenceSummary | null;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  const resolved = data ?? marketData;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Market Intelligence Snapshot
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Market Summary - Prominent at top */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center mb-1">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </div>
            {loading ? (
              <Skeleton className="mx-auto h-6 w-16" />
            ) : (
              <p className="text-lg font-semibold text-foreground">{resolved.marketSummary.tam}</p>
            )}
            <p className="text-xs text-muted-foreground">Est. TAM</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center mb-1">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
            {loading ? (
              <Skeleton className="mx-auto h-6 w-16" />
            ) : (
              <p className="text-lg font-semibold text-[hsl(var(--verified))]">{resolved.marketSummary.growthRate}</p>
            )}
            <p className="text-xs text-muted-foreground">Growth Rate</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center mb-1">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </div>
            {loading ? (
              <Skeleton className="mx-auto h-6 w-20" />
            ) : (
              <p className="text-lg font-semibold text-foreground">{resolved.marketSummary.competitionDensity}</p>
            )}
            <p className="text-xs text-muted-foreground">Competition</p>
          </div>
        </div>

        <Separator />

        {/* Geographic Demand with Heatmap */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            Geographic Demand
          </div>
          {loading ? (
            <div className="rounded-lg border bg-card p-3">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <USHeatmap demandData={resolved.geographicDemand} />
          )}
        </div>

        <Separator />

        {/* Target Audience - Compact horizontal layout */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Users className="h-4 w-4 text-muted-foreground" />
            Target Audience
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
              <Target className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Age Range</p>
                {loading ? (
                  <Skeleton className="h-4 w-20" />
                ) : (
                  <p className="text-sm font-medium">{resolved.targetAudience.ageRange}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Income</p>
                {loading ? (
                  <Skeleton className="h-4 w-28" />
                ) : (
                  <p className="text-sm font-medium">{resolved.targetAudience.incomeLevel}</p>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-5 w-24 rounded-full" />
                ))
              : resolved.targetAudience.interests.map((interest) => (
                  <Badge key={interest} variant="secondary" className="text-xs">
                    {interest}
                  </Badge>
                ))}
          </div>
        </div>

        <Button variant="outline" onClick={() => navigate("/market-intelligence")} className="w-full gap-2">
          See full market report
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
