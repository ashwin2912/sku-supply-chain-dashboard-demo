import { useEffect, useState } from "react";
import { ArrowRight, User, Package, MapPin, Store, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface BrandDetails {
  brand_name: string | null;
  product_categories: string[] | null;
  country_founded: string | null;
  target_sales_channels: string[] | null;
  us_entry_timeline: string | null;
}

export function ProfileOverviewCard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [brandDetails, setBrandDetails] = useState<BrandDetails | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchBrandDetails = async () => {
      try {
        const { data, error } = await supabase
          .from("brand_details")
          .select(
            "brand_name, product_categories, country_founded, target_sales_channels, us_entry_timeline",
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (error && error.code !== "PGRST116") {
          console.error("Error fetching brand details:", error);
        }
        setBrandDetails(data);
      } catch (error) {
        console.error("Error fetching brand details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBrandDetails();
  }, [user]);

  const formatCategories = (categories: string[] | null) => {
    if (!categories || categories.length === 0) return null;
    if (categories.length <= 2) return categories.join(", ");
    return `${categories.slice(0, 2).join(", ")} +${categories.length - 2} more`;
  };

  const formatChannels = (channels: string[] | null) => {
    if (!channels || channels.length === 0) return null;
    if (channels.length <= 2) return channels.join(", ");
    return `${channels.slice(0, 2).join(", ")} +${channels.length - 2} more`;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Profile Overview
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/supplier-profile")}
            className="gap-2"
          >
            View Profile
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid gap-3">
            <Skeleton className="h-5 w-64" />
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-5 w-52" />
          </div>
        ) : brandDetails ? (
          <div className="grid gap-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Package className="h-4 w-4" />
                <span>Product Categories</span>
              </div>
              <div className="text-right">
                {brandDetails.product_categories &&
                brandDetails.product_categories.length > 0 ? (
                  <div className="flex flex-wrap justify-end gap-1">
                    {brandDetails.product_categories.slice(0, 2).map((cat) => (
                      <Badge key={cat} variant="secondary" className="text-xs">
                        {cat}
                      </Badge>
                    ))}
                    {brandDetails.product_categories.length > 2 && (
                      <Badge variant="outline" className="text-xs">
                        +{brandDetails.product_categories.length - 2}
                      </Badge>
                    )}
                  </div>
                ) : (
                  <span className="text-muted-foreground text-sm">
                    Not specified
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>Origin Country</span>
              </div>
              <span className="font-medium text-foreground">
                {brandDetails.country_founded || "Not specified"}
              </span>
            </div>

            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Store className="h-4 w-4" />
                <span>Target Channels</span>
              </div>
              <div className="text-right">
                {brandDetails.target_sales_channels &&
                brandDetails.target_sales_channels.length > 0 ? (
                  <div className="flex flex-wrap justify-end gap-1">
                    {brandDetails.target_sales_channels
                      .slice(0, 2)
                      .map((channel) => (
                        <Badge
                          key={channel}
                          variant="outline"
                          className="text-xs"
                        >
                          {channel}
                        </Badge>
                      ))}
                    {brandDetails.target_sales_channels.length > 2 && (
                      <Badge variant="outline" className="text-xs">
                        +{brandDetails.target_sales_channels.length - 2}
                      </Badge>
                    )}
                  </div>
                ) : (
                  <span className="text-muted-foreground text-sm">
                    Not specified
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>US Market Timeline</span>
              </div>
              <span className="font-medium text-foreground">
                {brandDetails.us_entry_timeline || "Not specified"}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="text-muted-foreground text-sm">
              No brand details available. Complete your onboarding to see your
              profile overview.
            </p>
            <Button
              variant="link"
              size="sm"
              onClick={() => navigate("/onboarding")}
              className="mt-2"
            >
              Complete Onboarding
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
