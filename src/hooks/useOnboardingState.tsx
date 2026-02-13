import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "supplier_onboarding_data";
const STEP_KEY = "supplier_onboarding_step";

export interface OnboardingData {
  // Step 1: Company Details
  brandName: string;
  whatYouSell: string;
  currentSales: string;
  countryFounded: string;
  brandStatus: "pre_launch" | "launched" | "";
  usMarketTimeline: string;

  // Step 2: Business Address
  streetAddress: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  addressCountry: string;

  // Step 3: Ownership
  legalEntityName: string;
  primaryOwnerName: string;
  ownerTitle: string;
  ownershipPercentage: number | null;
  entityType: string;
  disclosures: string;

  // Step 4: Product Categories
  productCategories: string[];
  specificProducts: string;

  // Step 5: Manufacturing
  manufacturingCountries: string[];
  hasUsManufacturing: boolean;
  manufacturingDetails: string;

  // Step 6: Sales Channels
  targetSalesChannels: string[];
  targetGeographies: string[];
  targetCustomers: string;
  targetVolume: string;
  otherInfo: string;
}

const initialData: OnboardingData = {
  // Step 1
  brandName: "",
  whatYouSell: "",
  currentSales: "",
  countryFounded: "",
  brandStatus: "",
  usMarketTimeline: "",

  // Step 2
  streetAddress: "",
  city: "",
  stateProvince: "",
  postalCode: "",
  addressCountry: "",

  // Step 3
  legalEntityName: "",
  primaryOwnerName: "",
  ownerTitle: "",
  ownershipPercentage: null,
  entityType: "",
  disclosures: "",

  // Step 4
  productCategories: [],
  specificProducts: "",

  // Step 5
  manufacturingCountries: [],
  hasUsManufacturing: false,
  manufacturingDetails: "",

  // Step 6
  targetSalesChannels: [],
  targetGeographies: [],
  targetCustomers: "",
  targetVolume: "",
  otherInfo: "",
};

export function useOnboardingState() {
  const [data, setData] = useState<OnboardingData>(initialData);
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);
      const savedStep = localStorage.getItem(STEP_KEY);

      if (savedData) {
        setData(JSON.parse(savedData));
      }
      if (savedStep) {
        setCurrentStep(parseInt(savedStep, 10));
      }
    } catch (error) {
      console.error("Error loading onboarding data from localStorage:", error);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage whenever data changes
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (error) {
        console.error("Error saving onboarding data to localStorage:", error);
      }
    }
  }, [data, isLoaded]);

  // Save step to localStorage
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STEP_KEY, currentStep.toString());
      } catch (error) {
        console.error("Error saving step to localStorage:", error);
      }
    }
  }, [currentStep, isLoaded]);

  const updateData = useCallback((updates: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  }, []);

  const clearData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STEP_KEY);
    setData(initialData);
    setCurrentStep(1);
  }, []);

  const goToStep = useCallback((step: number) => {
    setCurrentStep(step);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, 6));
  }, []);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  }, []);

  return {
    data,
    updateData,
    clearData,
    currentStep,
    goToStep,
    nextStep,
    prevStep,
    isLoaded,
  };
}

// Select options for dropdowns
export const countryOptions = [
  "China",
  "Japan",
  "South Korea",
  "Germany",
  "France",
  "Italy",
  "United Kingdom",
  "India",
  "Brazil",
  "Mexico",
  "Other",
];

export const brandStatusOptions = [
  { value: "pre_launch", label: "Pre-launch" },
  { value: "launched", label: "Launched" },
];

export const usMarketTimelineOptions = [
  "Immediately",
  "1-3 months",
  "3-6 months",
  "6-12 months",
  "12+ months",
];

export const entityTypeOptions = [
  "Corporation",
  "LLC",
  "Partnership",
  "Sole Proprietorship",
  "Other",
];

export const productCategoryOptions = [
  "Electronics",
  "Fashion & Apparel",
  "Beauty & Personal Care",
  "Home & Garden",
  "Food & Beverage",
  "Health & Wellness",
  "Sports & Outdoors",
  "Toys & Games",
  "Automotive",
  "Pet Supplies",
  "Office Products",
  "Other",
];

export const manufacturingCountryOptions = [
  "China",
  "Vietnam",
  "India",
  "Bangladesh",
  "Indonesia",
  "Thailand",
  "Mexico",
  "Taiwan",
  "South Korea",
  "Japan",
  "Germany",
  "Italy",
  "United States",
  "Other",
];

export const salesChannelOptions = [
  "Amazon",
  "Walmart Marketplace",
  "Target Plus",
  "Own Website (D2C)",
  "Wholesale/Distributors",
  "Retail Stores",
  "TikTok Shop",
  "Instagram Shopping",
  "Other Marketplaces",
];

export const geographyOptions = [
  "Northeast",
  "Southeast",
  "Midwest",
  "Southwest",
  "West Coast",
  "Nationwide",
];
