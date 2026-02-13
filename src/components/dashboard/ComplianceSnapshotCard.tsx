import { ArrowRight, CheckCircle2, Circle, AlertTriangle, Shield, FileCheck, Scale, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

export type ComplianceSummary = {
  categories: Array<{
    name: string;
    items: Array<{ id: string; label: string; completed: boolean }>;
  }>;
  summary: {
    completedCount: number;
    totalCount: number;
    progressPercent: number;
  };
};

// Hardcoded compliance checklist grouped by category
const complianceCategories = [
  {
    name: "Regulatory",
    icon: Scale,
    items: [
      { id: "fda", label: "FDA Registration", completed: true },
      { id: "cpsc", label: "CPSC Compliance Certificate", completed: false },
      { id: "prop65", label: "California Prop 65", completed: false },
    ],
  },
  {
    name: "Documentation",
    icon: FileCheck,
    items: [
      { id: "labeling", label: "US Labeling Requirements", completed: true },
      { id: "customs", label: "Customs Documentation", completed: true },
    ],
  },
  {
    name: "Insurance & Safety",
    icon: ShieldAlert,
    items: [
      { id: "insurance", label: "Product Liability Insurance", completed: true },
    ],
  },
];

export function ComplianceSnapshotCard({
  data,
  loading,
}: {
  data?: ComplianceSummary | null;
  loading?: boolean;
}) {
  const navigate = useNavigate();

  const categories = data?.categories
    ? data.categories.map((c) => ({ ...c, icon: Scale }))
    : complianceCategories;

  const completedCount = data?.summary?.completedCount ?? complianceCategories.flatMap((c) => c.items).filter((i) => i.completed).length;
  const totalCount = data?.summary?.totalCount ?? complianceCategories.flatMap((c) => c.items).length;
  const missingCount = Math.max(0, totalCount - completedCount);
  const progressPercent = data?.summary?.progressPercent ?? (totalCount ? Math.round((completedCount / totalCount) * 100) : 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          Compliance Readiness
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Progress Overview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                {loading ? (
                  <Skeleton className="h-6 w-10" />
                ) : (
                  <span className="text-lg font-bold text-primary">{progressPercent}%</span>
                )}
              </div>
              <div>
                {loading ? (
                  <>
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="mt-2 h-4 w-40" />
                  </>
                ) : (
                  <>
                    <p className="font-medium text-foreground">
                      {completedCount} of {totalCount} Complete
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {missingCount > 0 ? `${missingCount} items remaining` : "All requirements met!"}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
          {loading ? <Skeleton className="h-2 w-full" /> : <Progress value={progressPercent} className="h-2" />}
        </div>

        <Separator />

        {/* Categorized Checklist */}
        <div className="space-y-4">
          {categories.map((category: any) => {
            const CategoryIcon = category.icon || Scale;
            const catCompleted = (category.items || []).filter((i: any) => i.completed).length;
            const catTotal = (category.items || []).length;
            
            return (
              <div key={category.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CategoryIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">{category.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {catCompleted}/{catTotal}
                  </span>
                </div>
                <div className="ml-6 space-y-1.5">
                  {loading
                    ? Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-8 w-full" />
                      ))
                    : (category.items || []).map((item: any) => (
                        <div
                          key={item.id}
                          className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
                            item.completed
                              ? "bg-[hsl(var(--verified))]/10"
                              : "bg-muted/50"
                          }`}
                        >
                          {item.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[hsl(var(--verified))]" />
                          ) : (
                            <Circle className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className={item.completed ? "text-foreground" : "text-muted-foreground"}>
                            {item.label}
                          </span>
                        </div>
                      ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Warning Alert */}
        {missingCount > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/50 bg-[hsl(var(--warning))]/10 p-3">
            <AlertTriangle className="h-5 w-5 text-[hsl(var(--warning))] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Action Required</p>
              {loading ? (
                <Skeleton className="mt-2 h-4 w-56" />
              ) : (
                <p className="text-xs text-muted-foreground">
                  {missingCount} missing item{missingCount > 1 ? "s" : ""} may delay your first shipment.
                </p>
              )}
            </div>
          </div>
        )}

        <Button variant="outline" onClick={() => navigate("/compliance-intelligence")} className="w-full gap-2">
          Continue compliance journey
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
