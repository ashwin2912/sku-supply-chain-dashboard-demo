import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { OnboardingLayout } from "@/components/onboarding/OnboardingLayout";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  useOnboardingState,
  productCategoryOptions,
} from "@/hooks/useOnboardingState";
import { useState } from "react";

const ProductCategories = () => {
  const navigate = useNavigate();
  const { data, updateData, isLoaded } = useOnboardingState();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (data.productCategories.length === 0) {
      newErrors.productCategories = "Please select at least one category";
    }
    if (!data.specificProducts.trim()) {
      newErrors.specificProducts = "Please describe your specific products";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) {
      navigate("/onboarding/manufacturing");
    }
  };

  const handleBack = () => {
    navigate("/onboarding/ownership");
  };

  if (!isLoaded) {
    return (
      <OnboardingLayout currentStep={4}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={4}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Product Categories</h1>
          <p className="text-muted-foreground">
            Tell us about the types of products you offer
          </p>
        </div>

        <div className="space-y-6">
          {/* Product Categories */}
          <div className="space-y-2">
            <Label>
              Product Categories <span className="text-destructive">*</span>
            </Label>
            <p className="text-sm text-muted-foreground mb-3">
              Select all categories that apply to your products
            </p>
            <MultiSelect
              options={productCategoryOptions}
              selected={data.productCategories}
              onChange={(selected) => updateData({ productCategories: selected })}
              columns={3}
            />
            {errors.productCategories && (
              <p className="text-sm text-destructive">{errors.productCategories}</p>
            )}
          </div>

          {/* Specific Products */}
          <div className="space-y-2">
            <Label htmlFor="specificProducts">
              Which specific products do you want to sell in the US?{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="specificProducts"
              value={data.specificProducts}
              onChange={(e) => updateData({ specificProducts: e.target.value })}
              placeholder="List your main products and any variations..."
              rows={4}
            />
            {errors.specificProducts && (
              <p className="text-sm text-destructive">{errors.specificProducts}</p>
            )}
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

export default ProductCategories;
