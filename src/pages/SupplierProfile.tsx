import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotification } from "@/hooks/useNotification";
import {
  Building2,
  MapPin,
  Mail,
  Phone,
  Globe,
  User,
  Warehouse,
  Store,
  Link2,
  Unlink,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Info,
  Package,
  Factory,
  ShoppingCart,
  Target,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { format } from "date-fns";
import { useSearchParams } from "react-router-dom";
import type { Tables } from "@/integrations/supabase/types";

interface ProfileData {
  company_name: string | null;
  contact_person: string | null;
  country: string | null;
  assigned_warehouse_id: string | null;
  shopify_domain: string | null;
  created_at: string;
}

interface CompanyDetails {
  company_name: string | null;
  business_address: string | null;
  phone_number: string | null;
  email: string | null;
  website: string | null;
  registration_number: string | null;
}

interface WarehouseData {
  name: string;
  address: string;
  contact_number: string;
  email: string;
  facility_lead: string | null;
}

interface ShopifyConnection {
  shop_domain: string;
  scope: string | null;
  created_at: string;
}

type BrandDetails = Tables<"brand_details">;

export default function SupplierProfile() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [companyDetails, setCompanyDetails] = useState<CompanyDetails | null>(
    null,
  );
  const [brandDetails, setBrandDetails] = useState<BrandDetails | null>(null);
  const [warehouses, setWarehouses] = useState<WarehouseData[]>([]);
  const [shopifyConnection, setShopifyConnection] =
    useState<ShopifyConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectingShopify, setConnectingShopify] = useState(false);
  const [shopDomainInput, setShopDomainInput] = useState("");
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchProfileData();

    // Listen for message from OAuth popup
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "SHOPIFY_CONNECTED") {
        showNotification("Shopify store connected successfully!", "success");
        fetchProfileData();
      }
    };

    window.addEventListener("message", handleMessage);

    // Check for OAuth success redirect (fallback)
    if (searchParams.get("shopify_connected") === "true") {
      showNotification("Shopify store connected successfully!", "success");
      searchParams.delete("shopify_connected");
      setSearchParams(searchParams);
      fetchProfileData(); // Refresh data
    }

    return () => window.removeEventListener("message", handleMessage);
  }, [user]);

  const fetchProfileData = async () => {
    if (!user) return;

    try {
      // Fetch basic profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select(
          "company_name, contact_person, country, assigned_warehouse_id, shopify_domain, created_at",
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Fetch Shopify OAuth connection
      const { data: tokenData, error: tokenError } = await supabase
        .from("supplier_shopify_tokens")
        .select("shop_domain, scope, created_at")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!tokenError && tokenData) {
        setShopifyConnection(tokenData);
      } else {
        setShopifyConnection(null);
      }

      // Fetch company details
      const { data: companyData, error: companyError } = await supabase
        .from("company_profile_legal")
        .select(
          "company_name, business_address, phone_number, email, website, registration_number",
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (companyError && companyError.code !== "PGRST116") throw companyError;
      setCompanyDetails(companyData);

      // Fetch brand details from onboarding
      const { data: brandData, error: brandError } = await supabase
        .from("brand_details")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (brandError && brandError.code !== "PGRST116") throw brandError;
      setBrandDetails(brandData);

      // Fetch assigned warehouses from junction table
      const { data: warehouseAssignments, error: warehouseError } = await (
        supabase as any
      )
        .from("supplier_warehouses")
        .select(
          `
          warehouse_id,
          warehouses: warehouse_id(
            name,
            address,
            contact_number,
            email,
            facility_lead
          )
        `,
        )
        .eq("user_id", user.id);

      if (warehouseError) throw warehouseError;

      const warehousesList = (warehouseAssignments || [])
        .map((item: any) => item.warehouses)
        .filter(Boolean) as WarehouseData[];

      setWarehouses(warehousesList);
    } catch (error) {
      console.error("Error fetching profile:", error);
      showNotification("Failed to load profile data", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSyncHistoricalOrders = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "fetch-shopify-historical-orders",
      );
      if (error) throw error;
      if (data.error) throw new Error(data.error);

      showNotification(
        data.message || "Historical orders synced successfully",
        "success",
      );
    } catch (error: any) {
      console.error("Error syncing orders:", error);
      showNotification(
        error.message || "Failed to sync historical orders",
        "error",
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleConnectShopify = async () => {
    if (!shopDomainInput.trim()) {
      showNotification("Please enter your Shopify store domain", "error");
      return;
    }

    setConnectingShopify(true);
    try {
      // Clean up shop domain
      let shopDomain = shopDomainInput.trim().toLowerCase();
      if (!shopDomain.includes(".myshopify.com")) {
        shopDomain = `${shopDomain}.myshopify.com`;
      }
      shopDomain = shopDomain.replace(/^https?:\/\//, "").replace(/\/$/, "");

      // Initiate OAuth flow
      const { data, error } = await supabase.functions.invoke(
        "shopify-oauth-init",
        {
          body: {
            shopDomain,
            appOrigin: window.location.origin,
          },
        },
      );

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      if (data.authUrl) {
        // Open OAuth in a popup window (Shopify blocks iframes)
        const width = 600;
        const height = 700;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;

        const popup = window.open(
          data.authUrl,
          "shopify-oauth",
          `width=${width},height=${height},left=${left},top=${top},scrollbars=yes`,
        );

        if (!popup) {
          // Popup was blocked, try direct navigation
          showNotification("Please allow popups or open in a new tab", "info");
          window.open(data.authUrl, "_blank");
        }
      } else {
        throw new Error("No authorization URL returned");
      }
    } catch (error: any) {
      console.error("Error initiating Shopify OAuth:", error);
      showNotification(
        error.message || "Failed to connect to Shopify",
        "error",
      );
    } finally {
      setConnectingShopify(false);
    }
  };

  const handleDisconnectShopify = async () => {
    if (
      !confirm(
        "Are you sure you want to disconnect your Shopify store? This will remove the connection.",
      )
    ) {
      return;
    }

    setDisconnecting(true);
    try {
      const { error } = await supabase
        .from("supplier_shopify_tokens")
        .delete()
        .eq("user_id", user!.id);

      if (error) throw error;

      // Also clear shopify_domain from profile
      await supabase
        .from("profiles")
        .update({ shopify_domain: null })
        .eq("user_id", user!.id);

      setShopifyConnection(null);
      setProfile((prev) => (prev ? { ...prev, shopify_domain: null } : null));
      showNotification("Shopify store disconnected", "success");
    } catch (error: any) {
      console.error("Error disconnecting Shopify:", error);
      showNotification("Failed to disconnect Shopify store", "error");
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-foreground">
            Welcome, {profile?.company_name || "Supplier"}!
          </h1>
          <p className="text-muted-foreground">
            Approved on{" "}
            {profile?.created_at
              ? format(new Date(profile.created_at), "MMMM dd, yyyy")
              : "N/A"}
          </p>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Basic Profile */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <User className="h-5 w-5 text-primary" />
              </div>
              <CardTitle>Basic Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  Company Name
                </p>
                <p className="font-medium">
                  {profile?.company_name || "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  Contact Person
                </p>
                <p className="font-medium">
                  {profile?.contact_person || "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Country</p>
                <p className="font-medium">
                  {profile?.country || "Not provided"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Company Details */}
        {companyDetails && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <CardTitle>Company Details (Approved)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Company Name
                    </p>
                    <p className="font-medium">
                      {companyDetails.company_name || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Business Address
                    </p>
                    <p className="font-medium">
                      {companyDetails.business_address || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Phone Number
                    </p>
                    <p className="font-medium">
                      {companyDetails.phone_number || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">
                      {companyDetails.email || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Globe className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">Website</p>
                    <p className="font-medium">
                      {companyDetails.website || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Registration Number
                    </p>
                    <p className="font-medium">
                      {companyDetails.registration_number || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Brand Details from Onboarding */}
        {brandDetails && (
          <>
            {/* Brand Overview */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Briefcase className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>Brand Overview</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Brand Name
                    </p>
                    <p className="font-medium">
                      {brandDetails.brand_name || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      What You Sell
                    </p>
                    <p className="font-medium">
                      {brandDetails.what_they_sell || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Brand Status
                    </p>
                    <Badge
                      variant={
                        brandDetails.brand_status === "launched"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {brandDetails.brand_status === "launched"
                        ? "Launched"
                        : brandDetails.brand_status === "pre_launch"
                          ? "Pre-Launch"
                          : "Not specified"}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Country Founded
                    </p>
                    <p className="font-medium">
                      {brandDetails.country_founded || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Current Sales
                    </p>
                    <p className="font-medium">
                      {brandDetails.current_sales || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      US Market Timeline
                    </p>
                    <p className="font-medium">
                      {brandDetails.us_entry_timeline || "Not provided"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Business Address */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <MapPin className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>Business Address</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="md:col-span-2 lg:col-span-3">
                    <p className="text-sm text-muted-foreground mb-1">
                      Street Address
                    </p>
                    <p className="font-medium">
                      {brandDetails.street_address || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">City</p>
                    <p className="font-medium">
                      {brandDetails.city || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      State/Province
                    </p>
                    <p className="font-medium">
                      {brandDetails.state_province || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Postal Code
                    </p>
                    <p className="font-medium">
                      {brandDetails.postal_code || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Country
                    </p>
                    <p className="font-medium">
                      {brandDetails.address_country || "Not provided"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Ownership & Legal */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>Ownership & Legal</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Legal Entity Name
                    </p>
                    <p className="font-medium">
                      {brandDetails.legal_entity_name || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Entity Type
                    </p>
                    <p className="font-medium">
                      {brandDetails.entity_type || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Primary Owner
                    </p>
                    <p className="font-medium">
                      {brandDetails.primary_owner_name || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Owner Title
                    </p>
                    <p className="font-medium">
                      {brandDetails.owner_title || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Ownership Percentage
                    </p>
                    <p className="font-medium">
                      {brandDetails.ownership_percentage
                        ? `${brandDetails.ownership_percentage}%`
                        : "Not provided"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Products & Manufacturing */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Package className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>Products & Manufacturing</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Product Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {brandDetails.product_categories &&
                    brandDetails.product_categories.length > 0 ? (
                      brandDetails.product_categories.map((category) => (
                        <Badge key={category} variant="secondary">
                          {category}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground">
                        No categories specified
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Specific Products for US Market
                  </p>
                  <p className="font-medium">
                    {brandDetails.specific_products || "Not provided"}
                  </p>
                </div>
                <div className="border-t pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Factory className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-medium">Manufacturing</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Manufacturing Countries
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {brandDetails.manufacturing_countries &&
                        brandDetails.manufacturing_countries.length > 0 ? (
                          brandDetails.manufacturing_countries.map(
                            (country) => (
                              <Badge key={country} variant="outline">
                                {country}
                              </Badge>
                            ),
                          )
                        ) : (
                          <span className="text-muted-foreground">
                            Not specified
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        US-Based Manufacturing
                      </p>
                      <Badge
                        variant={
                          brandDetails.has_us_manufacturing
                            ? "default"
                            : "secondary"
                        }
                      >
                        {brandDetails.has_us_manufacturing ? "Yes" : "No"}
                      </Badge>
                    </div>
                  </div>
                  {brandDetails.manufacturing_details && (
                    <div className="mt-4">
                      <p className="text-sm text-muted-foreground mb-1">
                        Manufacturing Details
                      </p>
                      <p className="font-medium">
                        {brandDetails.manufacturing_details}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Market Strategy */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Target className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle>Market Strategy</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Target Sales Channels
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {brandDetails.target_sales_channels &&
                      brandDetails.target_sales_channels.length > 0 ? (
                        brandDetails.target_sales_channels.map((channel) => (
                          <Badge key={channel} variant="secondary">
                            <ShoppingCart className="h-3 w-3 mr-1" />
                            {channel}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted-foreground">
                          Not specified
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Target Geographies
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {brandDetails.target_geographies &&
                      brandDetails.target_geographies.length > 0 ? (
                        brandDetails.target_geographies.map((geo) => (
                          <Badge key={geo} variant="outline">
                            <MapPin className="h-3 w-3 mr-1" />
                            {geo}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted-foreground">
                          Not specified
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Target Customers
                    </p>
                    <p className="font-medium">
                      {brandDetails.target_customers || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Target Annual Volume
                    </p>
                    <p className="font-medium">
                      {brandDetails.target_volume || "Not provided"}
                    </p>
                  </div>
                </div>
                {brandDetails.additional_info && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Additional Information
                    </p>
                    <p className="font-medium">
                      {brandDetails.additional_info}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Shopify Store Integration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <Store className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <CardTitle>Shopify Store Integration</CardTitle>
                  <CardDescription>
                    Connect your Shopify store to sync orders automatically
                  </CardDescription>
                </div>
              </div>
              {shopifyConnection && (
                <Badge variant="default" className="bg-green-500">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {shopifyConnection ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Store className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">
                        {shopifyConnection.shop_domain}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Connected on{" "}
                        {format(
                          new Date(shopifyConnection.created_at),
                          "MMM dd, yyyy",
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`https://${shopifyConnection.shop_domain}/admin`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Open Admin
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSyncHistoricalOrders}
                      disabled={syncing}
                    >
                      <RefreshCw
                        className={`h-4 w-4 mr-1 ${syncing ? "animate-spin" : ""}`}
                      />
                      {syncing ? "Syncing..." : "Sync History"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDisconnectShopify}
                      disabled={disconnecting}
                    >
                      <Unlink className="h-4 w-4 mr-1" />
                      {disconnecting ? "Disconnecting..." : "Disconnect"}
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Your Shopify store is connected. Orders and fulfillments will
                  be automatically synced.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <Alert className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <AlertTitle className="text-blue-800 dark:text-blue-300">
                    Initial Setup Required
                  </AlertTitle>
                  <AlertDescription className="text-blue-700 dark:text-blue-400">
                    To integrate your store, you must first install the Bulkware
                    app on your Shopify store.
                    <a
                      href="https://admin.shopify.com/oauth/install_custom_app?client_id=f7ee067888a7b60fc66f1b35e3f299d8&no_redirect=true&signature=eyJleHBpcmVzX2F0IjoxNzY5NzEyNjUyLCJwZXJtYW5lbnRfZG9tYWluIjoiYmF5YW5ncm9tLm15c2hvcGlmeS5jb20iLCJjbGllbnRfaWQiOiJmN2VlMDY3ODg4YTdiNjBmYzY2ZjFiMzVlM2YyOTlkOCIsInB1cnBvc2UiOiJjdXN0b21fYXBwIiwibWVyY2hhbnRfb3JnYW5pemF0aW9uX2lkIjoxODkzNjg3NjF9--d6bb4b699aeaf11d861a9ef79bea3cfd4cc0a60c"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1 font-semibold underline hover:text-blue-900 dark:hover:text-blue-200"
                    >
                      Click here to install the app
                    </a>
                  </AlertDescription>
                </Alert>

                <p className="text-sm text-muted-foreground">
                  Once installed, enter your shop domain below and click connect
                  to enable automatic order syncing.
                </p>
                <div className="flex gap-2">
                  <Input
                    placeholder="your-store.myshopify.com"
                    value={shopDomainInput}
                    onChange={(e) => setShopDomainInput(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleConnectShopify}
                    disabled={connectingShopify || !shopDomainInput.trim()}
                  >
                    <Link2 className="h-4 w-4 mr-2" />
                    {connectingShopify
                      ? "Connecting..."
                      : "Connect with Shopify"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  You will be redirected to Shopify to authorize the connection.
                  Required permissions: read/write orders, read/write
                  fulfillments.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Warehouse Assignment */}
        {warehouses.length > 0 ? (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Warehouse className="h-5 w-5 text-primary" />
                </div>
                <CardTitle>Assigned Warehouses ({warehouses.length})</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {warehouses.map((warehouse, index) => (
                <div key={index} className="p-4 border rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Warehouse Name
                      </p>
                      <p className="font-medium">{warehouse.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Facility Lead
                      </p>
                      <p className="font-medium">
                        {warehouse.facility_lead || "Not assigned"}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-muted-foreground mb-1">
                        Address
                      </p>
                      <p className="font-medium">{warehouse.address}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Contact Number
                      </p>
                      <p className="font-medium">{warehouse.contact_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Email
                      </p>
                      <p className="font-medium">{warehouse.email}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Warehouse className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                No warehouses assigned yet
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
