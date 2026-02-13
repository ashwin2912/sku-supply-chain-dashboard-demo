import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { OnboardingLayout } from "@/components/onboarding/OnboardingLayout";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  useOnboardingState,
  manufacturingCountryOptions,
} from "@/hooks/useOnboardingState";
import { useState, useEffect } from "react";

const ManufacturingInfo = () => {
  const navigate = useNavigate();
  const { data, updateData, isLoaded } = useOnboardingState();
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Auto-check US manufacturing if United States is selected
  useEffect(() => {
    if (data.manufacturingCountries.includes("United States") && !data.hasUsManufacturing) {
      updateData({ hasUsManufacturing: true });
    }
  }, [data.manufacturingCountries, data.hasUsManufacturing, updateData]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (data.manufacturingCountries.length === 0) {
      newErrors.manufacturingCountries = "Please select at least one manufacturing country";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      navigate("/onboarding/sales-channels");
    }
  };

  const handleBack = () => {
    navigate("/onboarding/product-categories");
  };

  if (!isLoaded) {
    return (
      <OnboardingLayout currentStep={5}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={5}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Manufacturing</h1>
          <p className="text-muted-foreground">
            Tell us about where your products are manufactured
          </p>
        </div>

        <div className="space-y-6">
          {/* Manufacturing Countries */}
          <div className="space-y-2">
            <Label>
              Where are your products manufactured?{" "}
              <span className="text-destructive">*</span>
            </Label>
            <p className="text-sm text-muted-foreground mb-3">
              Select all countries where you have manufacturing operations
            </p>
            <MultiSelect
              options={manufacturingCountryOptions}
              selected={data.manufacturingCountries}
              onChange={(selected) =>
                updateData({ manufacturingCountries: selected })
              }
              columns={3}
            />
            {errors.manufacturingCountries && (
              <p className="text-sm text-destructive">
                {errors.manufacturingCountries}
              </p>
            )}
          </div>

          {/* US Manufacturing Checkbox */}
          <div className="flex items-center space-x-2 p-4 rounded-lg border bg-muted/30">
            <Checkbox
              id="hasUsManufacturing"
              checked={data.hasUsManufacturing}
              onCheckedChange={(checked) =>
                updateData({ hasUsManufacturing: checked as boolean })
              }
            />
            <Label
              htmlFor="hasUsManufacturing"
              className="text-sm font-normal cursor-pointer"
            >
              We have or plan to have US-based manufacturing
            </Label>
          </div>

          {/* Manufacturing Details */}
          <div className="space-y-2">
            <Label htmlFor="manufacturingDetails">
              Manufacturing Details (optional)
            </Label>
            <Textarea
              id="manufacturingDetails"
              value={data.manufacturingDetails}
              onChange={(e) =>
                updateData({ manufacturingDetails: e.target.value })
              }
              placeholder="Factory certifications, capacity, etc."
              rows={3}
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-8 pt-6 border-t">
          <Button variant="outline" onClick={handleBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button onClick={handleNext}>
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </OnboardingLayout>
  );
};

export default ManufacturingInfo;
