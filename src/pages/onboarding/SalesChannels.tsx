import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingLayout } from "@/components/onboarding/OnboardingLayout";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  useOnboardingState,
  salesChannelOptions,
  geographyOptions,
} from "@/hooks/useOnboardingState";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

function getFunctionErrorMessage(error: unknown): string {
  // Supabase functions errors often include a JSON body in `error.context.body`
  const anyErr = error as any;
  const body = anyErr?.context?.body;
  if (typeof body === "string") {
    try {
      const parsed = JSON.parse(body);
      if (typeof parsed?.error === "string") return parsed.error;
      if (typeof parsed?.message === "string") return parsed.message;
      return body;
    } catch {
      return body;
    }
  }

  if (anyErr?.message) return String(anyErr.message);
  return "Failed to complete onboarding. Please try again.";
}

const SalesChannels = () => {
  const navigate = useNavigate();
  const { data, updateData, clearData, isLoaded } = useOnboardingState();
  const { user } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (data.targetSalesChannels.length === 0) {
      newErrors.targetSalesChannels = "Please select at least one sales channel";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!user) {
      toast.error("You must be logged in to submit");
      return;
    }

    setIsSubmitting(true);

    try {
      const orbitPayload = {
        company_details: {
          brand_name: data.brandName,
          country_founded: data.countryFounded,
          what_they_sell: data.whatYouSell,
          brand_status: data.brandStatus || "",
          current_sales: data.currentSales || "",
          us_entry_timeline: data.usMarketTimeline || "",
        },
        business_address: {
          street_address: data.streetAddress,
          city: data.city,
          state_province: data.stateProvince,
          postal_code: data.postalCode,
          country: data.addressCountry,
        },
        ownership_disclosures: {
          legal_entity_name: data.legalEntityName,
          entity_type: data.entityType,
          owner_name: data.primaryOwnerName,
          owner_title: data.ownerTitle,
          ownership_percentage: data.ownershipPercentage ?? 0,
          any_disclosures: data.disclosures || "",
        },
        product_categories: {
          categories: data.productCategories,
          products_for_us: data.specificProducts,
        },
        manufacturing_location: {
          manufacturing_countries: data.manufacturingCountries,
          has_us_manufacturing: data.hasUsManufacturing,
          manufacturing_details: data.manufacturingDetails || "",
        },
        us_sales_channels: {
          target_channels: data.targetSalesChannels,
          target_customers: data.targetCustomers || "",
          target_volume: data.targetVolume || "",
          target_geographies: data.targetGeographies,
          additional_info: data.otherInfo || "",
        },
      };

      const { data: res, error } = await supabase.functions.invoke(
        "orbit-onboarding-submit",
        { body: orbitPayload },
      );

      if (error) {
        console.error("orbit-onboarding-submit invoke error", error);
        const msg = getFunctionErrorMessage(error);
        throw new Error(msg);
      }

      if (!res?.id) {
        throw new Error("Orbit onboarding did not return a brand id");
      }
      
      // Clear local storage
      clearData();

      // Show success message
      toast.success("Onboarding completed successfully!");

      // Navigate to dashboard
      navigate("/supplier-dashboard");
    } catch (error: any) {
      console.error("Error completing onboarding:", error);
      toast.error(getFunctionErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate("/onboarding/manufacturing");
  };

  if (!isLoaded) {
    return (
      <OnboardingLayout currentStep={6}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={6}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Sales Channels</h1>
          <p className="text-muted-foreground">
            Tell us about your target markets and sales strategy
          </p>
        </div>

        <div className="space-y-6">
          {/* Target Sales Channels */}
          <div className="space-y-2">
            <Label>
              Target Sales Channels <span className="text-destructive">*</span>
            </Label>
            <p className="text-sm text-muted-foreground mb-3">
              Select all channels where you plan to sell
            </p>
            <MultiSelect
              options={salesChannelOptions}
              selected={data.targetSalesChannels}
              onChange={(selected) =>
                updateData({ targetSalesChannels: selected })
              }
              columns={3}
            />
            {errors.targetSalesChannels && (
              <p className="text-sm text-destructive">
                {errors.targetSalesChannels}
              </p>
            )}
          </div>

          {/* Target Geographies */}
          <div className="space-y-2">
            <Label>Target Geographies (optional)</Label>
            <p className="text-sm text-muted-foreground mb-3">
              Which US regions are you targeting?
            </p>
            <MultiSelect
              options={geographyOptions}
              selected={data.targetGeographies}
              onChange={(selected) =>
                updateData({ targetGeographies: selected })
              }
              columns={3}
            />
          </div>

          {/* Target Customers */}
          <div className="space-y-2">
            <Label htmlFor="targetCustomers">Target Customers (optional)</Label>
            <Input
              id="targetCustomers"
              value={data.targetCustomers}
              onChange={(e) => updateData({ targetCustomers: e.target.value })}
              placeholder="e.g., Young professionals, Families, etc."
            />
          </div>

          {/* Target Volume */}
          <div className="space-y-2">
            <Label htmlFor="targetVolume">Target Volume (Annual) (optional)</Label>
            <Input
              id="targetVolume"
              value={data.targetVolume}
              onChange={(e) => updateData({ targetVolume: e.target.value })}
              placeholder="e.g., $500K - $1M"
            />
          </div>

          {/* Other Info */}
          <div className="space-y-2">
            <Label htmlFor="otherInfo">Any other relevant information? (optional)</Label>
            <Textarea
              id="otherInfo"
              value={data.otherInfo}
              onChange={(e) => updateData({ otherInfo: e.target.value })}
              placeholder="Anything else we should know..."
              rows={4}
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-8 pt-6 border-t">
          <Button variant="outline" onClick={handleBack} disabled={isSubmitting}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Submit
              </>
            )}
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  );
};

export default SalesChannels;
