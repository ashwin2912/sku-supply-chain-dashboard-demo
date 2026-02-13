import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useNotification } from "@/hooks/useNotification";
import { supabase } from "@/integrations/supabase/client";
import { Flag, ArrowLeft } from "lucide-react";
import { adminLoginSchema } from '@/lib/validation-schemas';

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const { showNotification } = useNotification();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Clear previous errors
    setEmailError('');
    setPasswordError('');

    // Validate input
    const validation = adminLoginSchema.safeParse({ email: email.trim(), password });
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      if (errors.email?.[0]) setEmailError(errors.email[0]);
      if (errors.password?.[0]) setPasswordError(errors.password[0]);
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await signIn(email, password);
      
      if (error) {
        showNotification(error.message, "error");
        return;
      }

      // Check if user has admin role or is an active staff member
      const { data: session } = await supabase.auth.getSession();
      if (session?.session?.user) {
        const userId = session.session.user.id;
        
        // Check for admin role
        const { data: userRole } = await supabase
          .rpc('get_user_role', { _user_id: userId });
        
        // Check for staff role
        const { data: staffRole } = await supabase
          .rpc('get_staff_role', { _user_id: userId });

        // Allow access if user is admin or has an active staff role
        if (userRole === 'admin' || (staffRole && (staffRole === 'full_access' || staffRole === 'maintainer'))) {
          const displayRole = userRole === 'admin' ? 'admin' : `staff (${staffRole})`;
          showNotification(`Successfully signed in as ${displayRole}`, "success");
          navigate("/admin/dashboard");
        } else {
          await supabase.auth.signOut();
          // Clear all localStorage and sessionStorage to ensure tokens are cleared
          localStorage.clear();
          sessionStorage.clear();
          showNotification("Access denied. Admin or staff credentials required.", "error");
          return;
        }
      }
    } catch (error) {
      showNotification("An unexpected error occurred", "error");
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
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-extrabold">Administrator Login</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignIn} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">Username or Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your username or email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`py-3 ${emailError ? "border-destructive" : ""}`}
                  required
                />
                {emailError && <p className="text-sm font-medium text-destructive">{emailError}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <PasswordInput
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`py-3 ${passwordError ? "border-destructive" : ""}`}
                  required
                />
                {passwordError && <p className="text-sm font-medium text-destructive">{passwordError}</p>}
              </div>

              <div className="text-right">
                <Link to="/admin/forgot-password" className="text-sm font-medium text-primary hover:text-primary/80">
                  Forgot Password?
                </Link>
              </div>

              <Button 
                type="submit" 
                className="w-full py-3 font-bold" 
                disabled={isLoading}
              >
                {isLoading ? "Signing In..." : "Login"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}