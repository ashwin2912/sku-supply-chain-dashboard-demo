import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OnboardingLayout } from "@/components/onboarding/OnboardingLayout";
import {
  useOnboardingState,
  countryOptions,
  brandStatusOptions,
  usMarketTimelineOptions,
} from "@/hooks/useOnboardingState";
import { useState } from "react";

const CompanyDetails = () => {
  const navigate = useNavigate();
  const { data, updateData, isLoaded } = useOnboardingState();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!data.brandName.trim()) {
      newErrors.brandName = "Brand name is required";
    }
    if (!data.whatYouSell.trim()) {
      newErrors.whatYouSell = "Please describe what you sell";
    }
    if (!data.countryFounded) {
      newErrors.countryFounded = "Please select a country";
    }
    if (!data.brandStatus) {
      newErrors.brandStatus = "Please select brand status";
    }
    if (!data.usMarketTimeline) {
      newErrors.usMarketTimeline = "Please select a timeline";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      navigate("/onboarding/business-address");
    }
  };

  if (!isLoaded) {
    return (
      <OnboardingLayout currentStep={1}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={1}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Company Details</h1>
          <p className="text-muted-foreground">
            Tell us about your brand and business
          </p>
        </div>

        <div className="space-y-6">
          {/* Brand Name */}
          <div className="space-y-2">
            <Label htmlFor="brandName">
              Brand Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="brandName"
              value={data.brandName}
              onChange={(e) => updateData({ brandName: e.target.value })}
              placeholder="Your brand name"
            />
            {errors.brandName && (
              <p className="text-sm text-destructive">{errors.brandName}</p>
            )}
          </div>

          {/* What do you sell */}
          <div className="space-y-2">
            <Label htmlFor="whatYouSell">
              What do you sell / plan to sell? <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="whatYouSell"
              value={data.whatYouSell}
              onChange={(e) => updateData({ whatYouSell: e.target.value })}
              placeholder="Describe your products or services..."
              rows={3}
            />
            {errors.whatYouSell && (
              <p className="text-sm text-destructive">{errors.whatYouSell}</p>
            )}
          </div>

          {/* Country Founded */}
          <div className="space-y-2">
            <Label>
              Country Founded <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.countryFounded}
              onValueChange={(value) => updateData({ countryFounded: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                {countryOptions.map((country) => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.countryFounded && (
              <p className="text-sm text-destructive">{errors.countryFounded}</p>
            )}
          </div>

          {/* Brand Status */}
          <div className="space-y-2">
            <Label>
              Brand Status <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.brandStatus}
              onValueChange={(value: "pre-launch" | "launched") =>
                updateData({ brandStatus: value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {brandStatusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.brandStatus && (
              <p className="text-sm text-destructive">{errors.brandStatus}</p>
            )}
          </div>

          {/* Current Sales (conditional) */}
          {data.brandStatus === "launched" && (
            <div className="space-y-2">
              <Label htmlFor="currentSales">Current Sales (Annual)</Label>
              <Input
                id="currentSales"
                value={data.currentSales}
                onChange={(e) => updateData({ currentSales: e.target.value })}
                placeholder="e.g., $1M - $5M"
              />
            </div>
          )}

          {/* US Market Timeline */}
          <div className="space-y-2">
            <Label>
              When are you looking to enter the US market?{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.usMarketTimeline}
              onValueChange={(value) => updateData({ usMarketTimeline: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select timeline" />
              </SelectTrigger>
              <SelectContent>
                {usMarketTimelineOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.usMarketTimeline && (
              <p className="text-sm text-destructive">{errors.usMarketTimeline}</p>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-end mt-8 pt-6 border-t">
          <Button onClick={handleNext}>
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  );
};

export default CompanyDetails;
