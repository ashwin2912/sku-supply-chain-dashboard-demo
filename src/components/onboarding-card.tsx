import { ChevronRight, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";

type OnboardingStatus = "verified" | "recheck" | "submitted" | "under-verification" | "pending";

interface OnboardingCardProps {
  title: string;
  icon: LucideIcon;
  status: OnboardingStatus;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
}

export function OnboardingCard({ 
  title, 
  icon: Icon, 
  status, 
  subtitle, 
  onClick,
  className 
}: OnboardingCardProps) {
  const getCardBorderClass = () => {
    switch (status) {
      case "verified":
        return "border-verified-border bg-verified-bg/20";
      case "recheck":
        return "border-recheck-border bg-recheck-bg/20";
      case "submitted":
        return "border-submitted-border bg-submitted-bg/20";
      case "under-verification":
        return "border-under-verification-border bg-under-verification-bg/20";
      case "pending":
      default:
        return "border-border bg-card hover:bg-accent/50";
    }
  };

  return (
    <div 
      className={cn(
        "flex items-center justify-between p-4 rounded-lg border transition-all duration-200 cursor-pointer group",
        getCardBorderClass(),
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">
          <Icon className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <StatusBadge variant={status} />
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
      </div>
    </div>
  );
}