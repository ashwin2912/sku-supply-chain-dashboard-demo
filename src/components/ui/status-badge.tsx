import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const statusBadgeVariants = cva(
  "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        verified: "bg-verified-bg text-verified border border-verified-border",
        recheck: "bg-recheck-bg text-recheck border border-recheck-border",
        submitted: "bg-submitted-bg text-submitted border border-submitted-border",
        "under-verification": "bg-under-verification-bg text-under-verification border border-under-verification-border",
        pending: "bg-pending-bg text-pending border border-pending-border",
      },
    },
    defaultVariants: {
      variant: "pending",
    },
  }
);

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof statusBadgeVariants> {
  variant?: "verified" | "recheck" | "submitted" | "under-verification" | "pending";
}

function StatusBadge({ className, variant, ...props }: StatusBadgeProps) {
  const getStatusText = () => {
    switch (variant) {
      case "verified":
        return "Verified";
      case "recheck":
        return "Re-check";
      case "submitted":
        return "Submitted";
      case "under-verification":
        return "Under verification";
      case "pending":
      default:
        return "Pending";
    }
  };

  return (
    <div className={cn(statusBadgeVariants({ variant }), className)} {...props}>
      {getStatusText()}
    </div>
  );
}

export { StatusBadge, statusBadgeVariants };