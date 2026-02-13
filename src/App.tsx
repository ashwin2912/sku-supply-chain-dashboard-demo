import React from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { NotificationProvider } from "@/hooks/useNotification";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminRoute from "@/components/AdminRoute";
import { AdminLayout } from "@/components/AdminLayout";
import { SupplierLayout } from "@/components/SupplierLayout";
import Index from "./pages/Index";
import OnboardingWelcome from "./pages/OnboardingWelcome";
import CompanyDetails from "./pages/onboarding/CompanyDetails";
import BusinessAddress from "./pages/onboarding/BusinessAddress";
import OwnershipInfo from "./pages/onboarding/OwnershipInfo";
import ProductCategories from "./pages/onboarding/ProductCategories";
import ManufacturingInfo from "./pages/onboarding/ManufacturingInfo";
import SalesChannels from "./pages/onboarding/SalesChannels";
import FinancialTaxDetails from "./pages/FinancialTaxDetails";
import CompanyProfileLegal from "./pages/CompanyProfileLegal";
import OwnershipDisclosures from "./pages/OwnershipDisclosures";
import QualityOperations from "./pages/QualityOperations";
import ComplianceESG from "./pages/ComplianceESG";
import SupplierProfile from "./pages/SupplierProfile";
import SupplierDashboard from "./pages/SupplierDashboard";
import Insurance from "./pages/Insurance";
import AgreementsPricing from "./pages/AgreementsPricing";
import AuthPage from "./pages/AuthPage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminSupplierDetail from "./pages/AdminSupplierDetail";
import AddStaffMember from "./pages/AddStaffMember";
import StaffMembersList from "./pages/StaffMembersList";
import Warehouses from "./pages/Warehouses";
import AddWarehouse from "./pages/AddWarehouse";
import SupplierWarehouses from "./pages/SupplierWarehouses";
import WarehouseDetail from "./pages/WarehouseDetail";
import WarehouseOwnerLogin from "./pages/WarehouseOwnerLogin";
import WarehouseOwnerDashboard from "./pages/WarehouseOwnerDashboard";
import WarehouseSuppliers from "./pages/WarehouseSuppliers";
import WarehouseShipments from "./pages/WarehouseShipments";
import WarehouseOwnerRoute from "./components/WarehouseOwnerRoute";
import { WarehouseLayout } from "./components/WarehouseLayout";
import SetupPassword from "./pages/SetupPassword";
import ForgotPassword from "./pages/ForgotPassword";
import AdminForgotPassword from "./pages/AdminForgotPassword";
import AdminResetPassword from "./pages/AdminResetPassword";
import WarehouseForgotPassword from "./pages/WarehouseForgotPassword";
import WarehouseResetPassword from "./pages/WarehouseResetPassword";
import ResetPassword from "./pages/ResetPassword";
import Shipments from "./pages/Shipments";
import CreateShipment from "./pages/CreateShipment";
import Inventory from "./pages/Inventory";
import Orders from "./pages/Orders";
import ShopifyOrders from "./pages/ShopifyOrders";
import ShopifyFulfillments from "./pages/ShopifyFulfillments";
import WarehouseInventory from "./pages/WarehouseInventory";
import WarehouseOrders from "./pages/WarehouseOrders";
import MarketIntelligence from "./pages/MarketIntelligence";
import ComplianceIntelligence from "./pages/ComplianceIntelligence";
import NotFound from "./pages/NotFound";
import ShopifyOAuthTest from "./pages/ShopifyOAuthTest";
import DemoSupplierDashboard from "./pages/DemoSupplierDashboard";
import DemoWarehousing from "./pages/DemoWarehousing";
import DemoSkuPerformance from "./pages/DemoSkuPerformance";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <NotificationProvider>
      <AuthProvider>
        <TooltipProvider>
          {/* <Toaster />
        <Sonner /> */}
          <BrowserRouter>
            <Routes>
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin/forgot-password"
                element={<AdminForgotPassword />}
              />
              <Route
                path="/admin/reset-password"
                element={<AdminResetPassword />}
              />
              <Route
                path="/admin/dashboard"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <AdminDashboard />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/supplier/:supplierId"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <AdminSupplierDetail />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/staff-members"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <StaffMembersList />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/add-staff"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <AddStaffMember />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/warehouses"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <Warehouses />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/add-warehouse"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <AddWarehouse />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/shopify-orders"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <ShopifyOrders />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/shopify-fulfillments"
                element={
                  <AdminRoute>
                    <AdminLayout>
                      <ShopifyFulfillments />
                    </AdminLayout>
                  </AdminRoute>
                }
              />
              <Route path="/setup-password" element={<SetupPassword />} />
              <Route path="/" element={<Index />} />
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <OnboardingWelcome />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/company-details"
                element={
                  <ProtectedRoute>
                    <CompanyDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/business-address"
                element={
                  <ProtectedRoute>
                    <BusinessAddress />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/ownership"
                element={
                  <ProtectedRoute>
                    <OwnershipInfo />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/product-categories"
                element={
                  <ProtectedRoute>
                    <ProductCategories />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/manufacturing"
                element={
                  <ProtectedRoute>
                    <ManufacturingInfo />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/sales-channels"
                element={
                  <ProtectedRoute>
                    <SalesChannels />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/supplier-dashboard"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <SupplierDashboard />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/supplier-profile"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <SupplierProfile />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/shipments"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <Shipments />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-shipment"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <CreateShipment />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/warehouses"
                element={
                  <ProtectedRoute>
                    <SupplierWarehouses />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/warehouses/:warehouseId"
                element={
                  <ProtectedRoute>
                    <WarehouseDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inventory"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <Inventory />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <Orders />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/market-intelligence"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <MarketIntelligence />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compliance-intelligence"
                element={
                  <ProtectedRoute>
                    <SupplierLayout>
                      <ComplianceIntelligence />
                    </SupplierLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/company-profile"
                element={
                  <ProtectedRoute>
                    <CompanyProfileLegal />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/financial-tax"
                element={
                  <ProtectedRoute>
                    <FinancialTaxDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/ownership-disclosures"
                element={
                  <ProtectedRoute>
                    <OwnershipDisclosures />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/quality-operations"
                element={
                  <ProtectedRoute>
                    <QualityOperations />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/compliance-esg"
                element={
                  <ProtectedRoute>
                    <ComplianceESG />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/insurance"
                element={
                  <ProtectedRoute>
                    <Insurance />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/onboarding/agreements-pricing"
                element={
                  <ProtectedRoute>
                    <AgreementsPricing />
                  </ProtectedRoute>
                }
              />
              {/* Warehouse Owner Routes */}
              <Route
                path="/warehouse-owner-login"
                element={<WarehouseOwnerLogin />}
              />
              <Route
                path="/warehouse/login"
                element={<WarehouseOwnerLogin />}
              />
              <Route
                path="/warehouse/forgot-password"
                element={<WarehouseForgotPassword />}
              />
              <Route
                path="/warehouse/reset-password"
                element={<WarehouseResetPassword />}
              />
              <Route
                path="/warehouse/dashboard"
                element={
                  <WarehouseOwnerRoute>
                    <WarehouseLayout>
                      <WarehouseOwnerDashboard />
                    </WarehouseLayout>
                  </WarehouseOwnerRoute>
                }
              />
              <Route
                path="/warehouse/suppliers"
                element={
                  <WarehouseOwnerRoute>
                    <WarehouseLayout>
                      <WarehouseSuppliers />
                    </WarehouseLayout>
                  </WarehouseOwnerRoute>
                }
              />
              <Route
                path="/warehouse/inventory"
                element={
                  <WarehouseOwnerRoute>
                    <WarehouseLayout>
                      <WarehouseInventory />
                    </WarehouseLayout>
                  </WarehouseOwnerRoute>
                }
              />
              <Route
                path="/warehouse/orders"
                element={
                  <WarehouseOwnerRoute>
                    <WarehouseLayout>
                      <WarehouseOrders />
                    </WarehouseLayout>
                  </WarehouseOwnerRoute>
                }
              />
              <Route
                path="/warehouse/shipments"
                element={
                  <WarehouseOwnerRoute>
                    <WarehouseLayout>
                      <WarehouseShipments />
                    </WarehouseLayout>
                  </WarehouseOwnerRoute>
                }
              />

              {/* Demo / Test Routes */}
              <Route
                path="/demo"
                element={
                  <SupplierLayout>
                    <DemoSupplierDashboard />
                  </SupplierLayout>
                }
              />
              <Route
                path="/demo/warehousing"
                element={
                  <SupplierLayout>
                    <DemoWarehousing />
                  </SupplierLayout>
                }
              />
              <Route
                path="/demo/sku-performance"
                element={
                  <SupplierLayout>
                    <DemoSkuPerformance />
                  </SupplierLayout>
                }
              />
              <Route
                path="/shopify-oauth-test"
                element={<ShopifyOAuthTest />}
              />

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </NotificationProvider>
  </QueryClientProvider>
);

export default App;
