import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
import { useOnboardingState, entityTypeOptions } from "@/hooks/useOnboardingState";
import { useState } from "react";

const OwnershipInfo = () => {
  const navigate = useNavigate();
  const { data, updateData, isLoaded } = useOnboardingState();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!data.legalEntityName.trim()) {
      newErrors.legalEntityName = "Legal entity name is required";
    }
    if (!data.primaryOwnerName.trim()) {
      newErrors.primaryOwnerName = "Primary owner name is required";
    }
    if (!data.ownerTitle.trim()) {
      newErrors.ownerTitle = "Owner title is required";
    }
    if (data.ownershipPercentage === null || data.ownershipPercentage === undefined) {
      newErrors.ownershipPercentage = "Ownership percentage is required";
    } else if (data.ownershipPercentage < 0 || data.ownershipPercentage > 100) {
      newErrors.ownershipPercentage = "Percentage must be between 0 and 100";
    }
    if (!data.entityType) {
      newErrors.entityType = "Entity type is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      navigate("/onboarding/product-categories");
    }
  };

  const handleBack = () => {
    navigate("/onboarding/business-address");
  };

  if (!isLoaded) {
    return (
      <OnboardingLayout currentStep={3}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={3}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Ownership Information</h1>
          <p className="text-muted-foreground">
            Provide details about your company's legal structure and ownership
          </p>
        </div>

        <div className="space-y-6">
          {/* Legal Entity Name */}
          <div className="space-y-2">
            <Label htmlFor="legalEntityName">
              Legal Entity Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="legalEntityName"
              value={data.legalEntityName}
              onChange={(e) => updateData({ legalEntityName: e.target.value })}
              placeholder="Full legal name of your business"
            />
            {errors.legalEntityName && (
              <p className="text-sm text-destructive">{errors.legalEntityName}</p>
            )}
          </div>

          {/* Entity Type */}
          <div className="space-y-2">
            <Label>
              Entity Type <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.entityType}
              onValueChange={(value) => updateData({ entityType: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select entity type" />
              </SelectTrigger>
              <SelectContent>
                {entityTypeOptions.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.entityType && (
              <p className="text-sm text-destructive">{errors.entityType}</p>
            )}
          </div>

          {/* Primary Owner Name and Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="primaryOwnerName">
                Primary Owner Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="primaryOwnerName"
                value={data.primaryOwnerName}
                onChange={(e) => updateData({ primaryOwnerName: e.target.value })}
                placeholder="Full name"
              />
              {errors.primaryOwnerName && (
                <p className="text-sm text-destructive">{errors.primaryOwnerName}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ownerTitle">
                Owner Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ownerTitle"
                value={data.ownerTitle}
                onChange={(e) => updateData({ ownerTitle: e.target.value })}
                placeholder="e.g., CEO, Founder"
              />
              {errors.ownerTitle && (
                <p className="text-sm text-destructive">{errors.ownerTitle}</p>
              )}
            </div>
          </div>

          {/* Ownership Percentage */}
          <div className="space-y-2">
            <Label htmlFor="ownershipPercentage">
              Ownership Percentage <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                id="ownershipPercentage"
                type="number"
                min={0}
                max={100}
                value={data.ownershipPercentage ?? ""}
                onChange={(e) =>
                  updateData({
                    ownershipPercentage: e.target.value
                      ? Number(e.target.value)
                      : null,
                  })
                }
                placeholder="0-100"
                className="pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                %
              </span>
            </div>
            {errors.ownershipPercentage && (
              <p className="text-sm text-destructive">{errors.ownershipPercentage}</p>
            )}
          </div>

          {/* Disclosures */}
          <div className="space-y-2">
            <Label htmlFor="disclosures">
              Any disclosures or relevant information?
            </Label>
            <Textarea
              id="disclosures"
              value={data.disclosures}
              onChange={(e) => updateData({ disclosures: e.target.value })}
              placeholder="Legal matters, regulatory issues, etc."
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

export default OwnershipInfo;
