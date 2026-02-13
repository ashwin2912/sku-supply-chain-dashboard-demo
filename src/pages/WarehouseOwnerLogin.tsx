import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { Flag, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function WarehouseOwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const { signIn } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await signIn(email, password);

      if (error) {
        showNotification(error.message || "Failed to sign in", "error");
        setIsLoading(false);
        return;
      }

      // Ensure only warehouse owners can use this portal
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData?.session;

      if (session?.user) {
        const userId = session.user.id;

        const [
          { data: role, error: roleError },
          { data: staffRole, error: staffError },
          { data: warehouseOwner, error: warehouseError },
        ] = await Promise.all([
          supabase.rpc('get_user_role', { _user_id: userId }),
          supabase.rpc('get_staff_role', { _user_id: userId }),
          supabase
            .from('warehouse_owners')
            .select('id')
            .eq('user_id', userId)
            .maybeSingle(),
        ]);

        const isAdmin = !roleError && role === 'admin';
        const isStaff = !staffError && !!staffRole;
        const isWarehouseOwner = !warehouseError && !!warehouseOwner;

        if (!isWarehouseOwner) {
          // Not a warehouse owner – sign them out and guide to the right portal
          await supabase.auth.signOut();
          localStorage.clear();
          sessionStorage.clear();

          let message =
            "This login is only for warehouse owners. Please use the Supplier Login instead.";

          if (isAdmin || isStaff) {
            message =
              "This login is only for warehouse owners. You appear to be admin/staff – please use the Admin Login instead.";
          }

          showNotification(message, "error");
          setIsLoading(false);
          return;
        }

        navigate("/warehouse/dashboard");
      }
    } catch (error: any) {
      console.error("Login error:", error);
      showNotification(error.message || "Failed to sign in", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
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

      <main className="flex-grow flex flex-col items-center justify-center p-4">
        <Link to="/" className="mb-4 flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center space-y-4">
            <CardTitle className="text-2xl font-bold tracking-tight">
              Warehouse Owner Login
            </CardTitle>
          </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">Username or Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Username or Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="py-3"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="py-3"
                required
              />
            </div>
            <div className="flex items-center justify-end">
              <Link to="/warehouse/forgot-password" className="text-sm font-medium text-primary hover:text-primary/80">
                Forgot Password?
              </Link>
            </div>
            <Button type="submit" className="w-full py-3 font-bold" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Login"}
            </Button>
          </form>
        </CardContent>
      </Card>
      </main>
    </div>
  );
}
