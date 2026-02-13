import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  DollarSign,
  BarChart3,
  Users,
  MapPin,
  Target,
  Briefcase,
  ArrowLeft,
  Lightbulb,
  AlertCircle,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { USHeatmap } from "@/components/dashboard/USHeatmap";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type DemandLevel = "low" | "medium" | "high";

interface GeographicDemand {
  state: string;
  level: DemandLevel;
}

interface MarketIntelligenceFull {
  tam: string;
  sam: string;
  som: string;
  growth_rate: string;
  competition_density: string;
  target_geographies: string[];
  geographic_demand: GeographicDemand[];
  user_segments: string[];
  target_age_range: string;
  target_income_level: string;
  target_interests: string[];
  competitors: string[];
  market_trends: string;
}

interface MarketIntelligenceResponse {
  brandId: string;
  summary: {
    tam: string;
    growth_rate: string;
    competition_density: string;
    top_states: string[];
    target_age_range: string;
    target_income_level: string;
    target_interests: string[];
  };
  full: MarketIntelligenceFull;
}

export default function MarketIntelligence() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<MarketIntelligenceResponse | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data: res, error: fetchError } =
          await supabase.functions.invoke("orbit-market-intelligence");
        if (fetchError) throw fetchError;
        if (res?.error) throw new Error(res.error);
        setData(res);
      } catch (e) {
        console.error("Error fetching market intelligence:", e);
        setError(
          e instanceof Error ? e.message : "Failed to load market intelligence",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const full = data?.full;

  const getCompetitionColor = (density: string) => {
    const lower = density.toLowerCase();
    if (lower.includes("high")) return "text-red-600 dark:text-red-400";
    if (lower.includes("moderate") || lower.includes("medium"))
      return "text-yellow-600 dark:text-yellow-400";
    return "text-green-600 dark:text-green-400";
  };

  const getCompetitionBadgeVariant = (
    density: string,
  ): "default" | "secondary" | "destructive" => {
    const lower = density.toLowerCase();
    if (lower.includes("high")) return "destructive";
    if (lower.includes("moderate") || lower.includes("medium"))
      return "secondary";
    return "default";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/supplier-dashboard")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-primary" />
                Market Intelligence
              </h1>
              <p className="text-muted-foreground">
                Comprehensive market analysis for your US market entry
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6 space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Market Size Overview - Hero Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* TAM */}
          <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Total Addressable Market (TAM)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <>
                  <Skeleton className="h-10 w-24 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold text-primary">
                    {full?.tam?.split(" - ")[0] || "N/A"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {full?.tam?.split(" - ")[1] || "Total market size"}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* SAM */}
          <Card className="bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Target className="h-4 w-4" />
                Serviceable Addressable Market (SAM)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <>
                  <Skeleton className="h-10 w-24 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                    {full?.sam?.split(" - ")[0] || "N/A"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {full?.sam?.split(" - ")[1] || "Segment you can target"}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* SOM */}
          <Card className="bg-gradient-to-br from-green-500/5 to-green-500/10 border-green-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Serviceable Obtainable Market (SOM)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <>
                  <Skeleton className="h-10 w-24 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                    {full?.som?.split(" - ")[0] || "N/A"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {full?.som?.split(" - ")[1] || "Realistic market capture"}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Growth & Competition */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Market Growth
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <div className="flex items-center gap-4">
                  <div className="text-4xl font-bold text-[hsl(var(--verified))]">
                    {full?.growth_rate || "N/A"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Annual growth rate
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Competition Density
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <div className="flex items-center gap-4">
                  <Badge
                    variant={getCompetitionBadgeVariant(
                      full?.competition_density || "",
                    )}
                    className="text-lg px-4 py-2"
                  >
                    {full?.competition_density || "N/A"}
                  </Badge>
                  <div className="text-sm text-muted-foreground">
                    Market competition level
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Geographic Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Geographic Demand Analysis
            </CardTitle>
            <CardDescription>
              Demand levels across US states for your product category
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <>
                <USHeatmap demandData={full?.geographic_demand || []} />
                <Separator />
                <div>
                  <p className="text-sm font-medium mb-2">Target Geographies</p>
                  <div className="flex flex-wrap gap-2">
                    {full?.target_geographies?.map((geo) => (
                      <Badge key={geo} variant="outline">
                        <MapPin className="h-3 w-3 mr-1" />
                        {geo}
                      </Badge>
                    )) || (
                      <span className="text-muted-foreground">
                        No data available
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Target Demographics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Target Demographics
            </CardTitle>
            <CardDescription>
              Ideal customer profile for your products
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground mb-1">
                      Age Range
                    </p>
                    <p className="text-2xl font-semibold">
                      {full?.target_age_range || "N/A"}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground mb-1">
                      Income Level
                    </p>
                    <p className="text-lg font-semibold">
                      {full?.target_income_level || "N/A"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium mb-2">User Segments</p>
                  <div className="flex flex-wrap gap-2">
                    {full?.user_segments?.map((segment) => (
                      <Badge key={segment} variant="secondary">
                        <Users className="h-3 w-3 mr-1" />
                        {segment}
                      </Badge>
                    )) || (
                      <span className="text-muted-foreground">
                        No segments defined
                      </span>
                    )}
                  </div>
                </div>

                <Separator />

                <div>
                  <p className="text-sm font-medium mb-2">Target Interests</p>
                  <div className="flex flex-wrap gap-2">
                    {full?.target_interests?.map((interest) => (
                      <Badge key={interest} variant="outline">
                        {interest}
                      </Badge>
                    )) || (
                      <span className="text-muted-foreground">
                        No interests defined
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Competitive Landscape */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary" />
              Competitive Landscape
            </CardTitle>
            <CardDescription>
              Key competitors in your target market
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {full?.competitors?.map((competitor) => (
                  <div
                    key={competitor}
                    className="p-3 rounded-lg border bg-card text-center hover:bg-muted/50 transition-colors"
                  >
                    <p className="font-medium text-sm">{competitor}</p>
                  </div>
                )) || (
                  <p className="text-muted-foreground col-span-4">
                    No competitor data available
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Market Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              Market Trends & Insights
            </CardTitle>
            <CardDescription>
              Current trends and market dynamics
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-foreground leading-relaxed">
                  {full?.market_trends || "No market trends data available."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
