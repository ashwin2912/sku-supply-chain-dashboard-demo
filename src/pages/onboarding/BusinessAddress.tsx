import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OnboardingLayout } from "@/components/onboarding/OnboardingLayout";
import { useOnboardingState, countryOptions } from "@/hooks/useOnboardingState";
import { useState } from "react";

const BusinessAddress = () => {
  const navigate = useNavigate();
  const { data, updateData, isLoaded } = useOnboardingState();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!data.streetAddress.trim()) {
      newErrors.streetAddress = "Street address is required";
    }
    if (!data.city.trim()) {
      newErrors.city = "City is required";
    }
    if (!data.stateProvince.trim()) {
      newErrors.stateProvince = "State/Province is required";
    }
    if (!data.postalCode.trim()) {
      newErrors.postalCode = "Postal code is required";
    }
    if (!data.addressCountry) {
      newErrors.addressCountry = "Country is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      navigate("/onboarding/ownership");
    }
  };

  const handleBack = () => {
    navigate("/onboarding/company-details");
  };

  if (!isLoaded) {
    return (
      <OnboardingLayout currentStep={2}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={2}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Business Address</h1>
          <p className="text-muted-foreground">
            Enter your company's primary business address
          </p>
        </div>

        <div className="space-y-6">
          {/* Street Address */}
          <div className="space-y-2">
            <Label htmlFor="streetAddress">
              Street Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="streetAddress"
              value={data.streetAddress}
              onChange={(e) => updateData({ streetAddress: e.target.value })}
              placeholder="123 Main Street"
            />
            {errors.streetAddress && (
              <p className="text-sm text-destructive">{errors.streetAddress}</p>
            )}
          </div>

          {/* City and State in a row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="city"
                value={data.city}
                onChange={(e) => updateData({ city: e.target.value })}
                placeholder="City"
              />
              {errors.city && (
                <p className="text-sm text-destructive">{errors.city}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="stateProvince">
                State / Province <span className="text-destructive">*</span>
              </Label>
              <Input
                id="stateProvince"
                value={data.stateProvince}
                onChange={(e) => updateData({ stateProvince: e.target.value })}
                placeholder="State or Province"
              />
              {errors.stateProvince && (
                <p className="text-sm text-destructive">{errors.stateProvince}</p>
              )}
            </div>
          </div>

          {/* Postal Code and Country in a row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="postalCode">
                Postal Code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="postalCode"
                value={data.postalCode}
                onChange={(e) => updateData({ postalCode: e.target.value })}
                placeholder="Postal code"
              />
              {errors.postalCode && (
                <p className="text-sm text-destructive">{errors.postalCode}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                Country <span className="text-destructive">*</span>
              </Label>
              <Select
                value={data.addressCountry}
                onValueChange={(value) => updateData({ addressCountry: value })}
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
              {errors.addressCountry && (
                <p className="text-sm text-destructive">{errors.addressCountry}</p>
              )}
            </div>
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

export default BusinessAddress;
