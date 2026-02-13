import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Building2,
  Award,
  Scale,
  AlertCircle,
  ClipboardList,
  Truck,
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
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

interface ComplianceItem {
  id: string;
  label: string;
  completed: boolean;
}

interface ComplianceCategory {
  name: string;
  items: ComplianceItem[];
}

interface ComplianceFull {
  categories: ComplianceCategory[];
  customs_requirements: string[];
  regulatory_bodies: string[];
  certifications_needed: string[];
  key_regulations: string[];
  timeline_estimate: string;
}

interface ComplianceResponse {
  brandId: string;
  summary: {
    completed_count: number;
    total_count: number;
    progress_percent: number;
    summary_text: string;
  };
  full: ComplianceFull;
}

export default function ComplianceIntelligence() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ComplianceResponse | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data: res, error: fetchError } =
          await supabase.functions.invoke("orbit-compliance");
        if (fetchError) throw fetchError;
        if (res?.error) throw new Error(res.error);
        setData(res);
      } catch (e) {
        console.error("Error fetching compliance data:", e);
        setError(
          e instanceof Error ? e.message : "Failed to load compliance data",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const summary = data?.summary;
  const full = data?.full;

  const completedCount = summary?.completed_count ?? 0;
  const totalCount = summary?.total_count ?? 0;
  const progressPercent = summary?.progress_percent ?? 0;

  const getCategoryIcon = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes("fda") || lower.includes("regulatory")) return Scale;
    if (lower.includes("label") || lower.includes("document")) return FileText;
    if (lower.includes("test") || lower.includes("compliance"))
      return ClipboardList;
    return ShieldCheck;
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
                <ShieldCheck className="h-6 w-6 text-primary" />
                Compliance Intelligence
              </h1>
              <p className="text-muted-foreground">
                US market regulatory requirements and compliance checklist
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

        {/* Progress Overview & Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Progress Card */}
          <Card className="md:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Compliance Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  <Skeleton className="h-20 w-20 rounded-full mx-auto" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ) : (
                <div className="text-center space-y-4">
                  <div className="relative inline-flex items-center justify-center">
                    <div className="h-24 w-24 rounded-full border-8 border-muted flex items-center justify-center">
                      <span className="text-3xl font-bold text-primary">
                        {progressPercent}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="font-medium">
                      {completedCount} of {totalCount} Complete
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {totalCount - completedCount > 0
                        ? `${totalCount - completedCount} items remaining`
                        : "All requirements met!"}
                    </p>
                  </div>
                  <Progress value={progressPercent} className="h-2" />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timeline & Summary */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Compliance Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className="text-lg px-4 py-2 border-primary text-primary"
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      {full?.timeline_estimate || "N/A"}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      Estimated timeline to full compliance
                    </span>
                  </div>
                  <Separator />
                  <div className="p-4 rounded-lg bg-muted/50">
                    <p className="text-foreground leading-relaxed">
                      {summary?.summary_text || "No summary available."}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Compliance Checklist by Category */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              Compliance Checklist
            </CardTitle>
            <CardDescription>
              Track your progress through all required compliance items
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-6">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="h-6 w-48" />
                    <div className="space-y-2 ml-4">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                {full?.categories?.map((category) => {
                  const CategoryIcon = getCategoryIcon(category.name);
                  const catCompleted = category.items.filter(
                    (i) => i.completed,
                  ).length;
                  const catTotal = category.items.length;

                  return (
                    <div key={category.name} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CategoryIcon className="h-5 w-5 text-primary" />
                          <span className="font-semibold text-foreground">
                            {category.name}
                          </span>
                        </div>
                        <Badge variant="secondary">
                          {catCompleted}/{catTotal}
                        </Badge>
                      </div>
                      <div className="ml-7 space-y-2">
                        {category.items.map((item) => (
                          <div
                            key={item.id}
                            className={`flex items-center gap-3 rounded-lg px-4 py-3 border ${
                              item.completed
                                ? "bg-[hsl(var(--verified))]/10 border-[hsl(var(--verified))]/30"
                                : "bg-muted/30 border-muted"
                            }`}
                          >
                            {item.completed ? (
                              <CheckCircle2 className="h-5 w-5 text-[hsl(var(--verified))] shrink-0" />
                            ) : (
                              <Circle className="h-5 w-5 text-muted-foreground shrink-0" />
                            )}
                            <span
                              className={
                                item.completed
                                  ? "text-foreground"
                                  : "text-muted-foreground"
                              }
                            >
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }) || (
                  <p className="text-muted-foreground">
                    No compliance categories available.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Key Regulations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-primary" />
              Key Regulations
            </CardTitle>
            <CardDescription>
              Important regulations applicable to your products
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {full?.key_regulations?.map((regulation, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <Scale className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <span className="text-foreground">{regulation}</span>
                  </div>
                )) || (
                  <p className="text-muted-foreground">
                    No regulations data available.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Certifications & Regulatory Bodies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Certifications Needed */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                Certifications Needed
              </CardTitle>
              <CardDescription>
                Required certifications for US market entry
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {full?.certifications_needed?.map((cert, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card"
                    >
                      <Award className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span className="text-foreground text-sm">{cert}</span>
                    </div>
                  )) || (
                    <p className="text-muted-foreground">
                      No certification data available.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Regulatory Bodies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Regulatory Bodies
              </CardTitle>
              <CardDescription>
                Government agencies overseeing compliance
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {full?.regulatory_bodies?.map((body, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card"
                    >
                      <Building2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-foreground text-sm">{body}</span>
                    </div>
                  )) || (
                    <p className="text-muted-foreground">
                      No regulatory body data available.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Customs Requirements */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              Customs & Import Requirements
            </CardTitle>
            <CardDescription>
              Documentation and requirements for importing into the US
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {full?.customs_requirements?.map((req, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <span className="text-foreground text-sm">{req}</span>
                  </div>
                )) || (
                  <p className="text-muted-foreground col-span-2">
                    No customs requirements data available.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
