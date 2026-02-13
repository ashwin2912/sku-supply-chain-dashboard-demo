import { Link, Navigate } from "react-router-dom";
import { Truck, Warehouse, UserCog, Flag } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const { user, loading } = useAuth();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [checkingRole, setCheckingRole] = useState(true);
  const [onboardingStatus, setOnboardingStatus] = useState<"checking" | "approved" | "pending" | null>(null);

  useEffect(() => {
    const checkUserRole = async () => {
      if (!user) {
        setCheckingRole(false);
        return;
      }

      try {
        // Check if user is admin
        const { data: adminRole } = await supabase.rpc("get_user_role", { _user_id: user.id });

        if (adminRole === "admin") {
          setUserRole("admin");
          setCheckingRole(false);
          return;
        }

        // Check if user is staff
        const { data: staffRole } = await supabase.rpc("get_staff_role", { _user_id: user.id });

        if (staffRole && (staffRole === "full_access" || staffRole === "maintainer")) {
          setUserRole("staff");
          setCheckingRole(false);
          return;
        }

        // Default to supplier (warehouse owners will use their specific login)
        setUserRole("supplier");

        // Check onboarding status via profiles.onboarding_complete
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_complete")
          .eq("user_id", user.id)
          .single();

        if (profile?.onboarding_complete) {
          setOnboardingStatus("approved");
        } else {
          setOnboardingStatus("pending");
        }
      } catch (error) {
        console.error("Error checking user role:", error);
        setUserRole("supplier");
        setOnboardingStatus("pending");
      } finally {
        setCheckingRole(false);
      }
    };

    checkUserRole();
  }, [user]);

  // Show loading state
  if (loading || checkingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Redirect authenticated users to their appropriate dashboard
  if (user && userRole && !checkingRole) {
    if (userRole === "admin" || userRole === "staff") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (userRole === "supplier") {
      if (onboardingStatus === "approved") {
        return <Navigate to="/supplier-dashboard" replace />;
      }
      return <Navigate to="/onboarding" replace />;
    }
  }
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: "#f6f7f8" }}>
      <header className="w-full">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-3">
              <Flag className="w-8 h-8 text-[#137fec]" />
              <span className="text-2xl font-bold" style={{ color: "#1a1a1a" }}>
                Orbit
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 text-center">
          <h1 className="text-6xl sm:text-7xl font-extrabold tracking-tight" style={{ color: "#1a1a1a" }}>
            Welcome to Orbit
          </h1>
          <p className="mt-6 max-w-3xl mx-auto text-lg" style={{ color: "#6b7280" }}>
            Your central hub for streamlined supply chain management. Select your role to access your dedicated
            dashboard.
          </p>

          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4">
            <Link
              to="/auth"
              className="group block p-12 bg-white rounded-2xl transition-all duration-300 hover:shadow-2xl"
              style={{ border: "1px solid #e5e7eb" }}
            >
              <div className="flex flex-col items-center text-center">
                <div
                  className="flex items-center justify-center h-24 w-24 rounded-full mb-8"
                  style={{ backgroundColor: "#e0f2fe" }}
                >
                  <Truck className="h-12 w-12 text-[#137fec]" strokeWidth={1.5} />
                </div>
                <h3 className="text-2xl font-bold mb-4" style={{ color: "#1a1a1a" }}>
                  Supplier Login
                </h3>
                <p className="text-base leading-relaxed" style={{ color: "#6b7280" }}>
                  Access your portal to manage products, view orders, and track shipments.
                </p>
              </div>
            </Link>

            <Link
              to="/warehouse-owner-login"
              className="group block p-12 bg-white rounded-2xl transition-all duration-300 hover:shadow-2xl"
              style={{ border: "1px solid #e5e7eb" }}
            >
              <div className="flex flex-col items-center text-center">
                <div
                  className="flex items-center justify-center h-24 w-24 rounded-full mb-8"
                  style={{ backgroundColor: "#e0f2fe" }}
                >
                  <Warehouse className="h-12 w-12 text-[#137fec]" strokeWidth={1.5} />
                </div>
                <h3 className="text-2xl font-bold mb-4" style={{ color: "#1a1a1a" }}>
                  Warehouse Owner Login
                </h3>
                <p className="text-base leading-relaxed" style={{ color: "#6b7280" }}>
                  Manage inventory, oversee logistics, and coordinate with suppliers.
                </p>
              </div>
            </Link>

            <Link
              to="/admin/login"
              className="group block p-12 bg-white rounded-2xl transition-all duration-300 hover:shadow-2xl"
              style={{ border: "1px solid #e5e7eb" }}
            >
              <div className="flex flex-col items-center text-center">
                <div
                  className="flex items-center justify-center h-24 w-24 rounded-full mb-8"
                  style={{ backgroundColor: "#e0f2fe" }}
                >
                  <UserCog className="h-12 w-12 text-[#137fec]" strokeWidth={1.5} />
                </div>
                <h3 className="text-2xl font-bold mb-4" style={{ color: "#1a1a1a" }}>
                  Administrator Login
                </h3>
                <p className="text-base leading-relaxed" style={{ color: "#6b7280" }}>
                  Oversee all operations, manage user access, and view system-wide analytics.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </main>

      <footer className="mt-auto py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <p className="text-sm" style={{ color: "#6b7280" }}>
              © 2026 Orbit. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <a href="#" className="text-sm" style={{ color: "#6b7280" }}>
                Privacy
              </a>
              <a href="#" className="text-sm" style={{ color: "#6b7280" }}>
                Terms
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
