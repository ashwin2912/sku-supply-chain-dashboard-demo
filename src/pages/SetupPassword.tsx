import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { z } from "zod";

const passwordSchema = z.object({
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function SetupPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [passwordSetSuccess, setPasswordSetSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  useEffect(() => {
    // Listen for auth state changes to detect when the recovery token is exchanged
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session);
      
      // If session is established after recovery, user is authenticated
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        console.log('User authenticated via recovery link');
      }
    });

    // Check initial session
    const checkAuth = async () => {
      // Don't show error if password was just set successfully
      if (passwordSetSuccess) return;
      
      const { data: { session } } = await supabase.auth.getSession();
      console.log('Initial session check:', session);
      
      // Only redirect if no session and no recovery-related params
      const type = searchParams.get('type');
      const token = searchParams.get('token') || searchParams.get('token_hash');
      
      if (!session && !token && type !== 'recovery') {
        console.log('No valid auth context, redirecting to login');
        showNotification("Invalid or expired invitation link", "error");
        navigate("/admin/login");
      }
    };
    
    checkAuth();

    return () => {
      subscription.unsubscribe();
    };
  }, [searchParams, navigate, showNotification, passwordSetSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    // Validate input
    const validation = passwordSchema.safeParse({
      password,
      confirmPassword
    });

    if (!validation.success) {
      const fieldErrors = validation.error.flatten().fieldErrors;
      setErrors({
        password: fieldErrors.password?.[0] || '',
        confirmPassword: fieldErrors.confirmPassword?.[0] || ''
      });
      setIsLoading(false);
      return;
    }

    try {
      // Update password
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        showNotification(error.message, "error");
        setIsLoading(false);
        return;
      }

      // Get the user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user && user.email) {
        console.log('User authenticated:', { id: user.id, email: user.email });
        
        // Check if this is a warehouse owner
        const { data: warehouseCheck } = await supabase
          .from('warehouses')
          .select('id, is_active')
          .eq('owner_email', user.email)
          .maybeSingle();

        if (warehouseCheck) {
          // This is a warehouse owner - activate the warehouse
          console.log('Warehouse owner detected, activating warehouse:', warehouseCheck.id);
          
          const { error: warehouseError } = await supabase
            .from('warehouses')
            .update({ is_active: true })
            .eq('id', warehouseCheck.id);

          if (warehouseError) {
            console.error('Error activating warehouse:', warehouseError);
            showNotification("Failed to activate warehouse. Please contact administrator.", "error");
            setIsLoading(false);
            return;
          }

          console.log('Warehouse activated successfully');
          
          // Set success flag and redirect to warehouse login
          setPasswordSetSuccess(true);
          showNotification("Password set successfully! Redirecting to login...", "success");
          
          await supabase.auth.signOut();
          // Clear all localStorage and sessionStorage to ensure tokens are cleared
          localStorage.clear();
          sessionStorage.clear();
          
          setTimeout(() => {
            navigate("/warehouse/login");
          }, 1500);
          return;
        }
        
        // Check if staff member exists
        const { data: staffCheck, error: checkError } = await supabase
          .from('staff_members')
          .select('*')
          .eq('email', user.email)
          .single();
          
        console.log('Staff member check:', { staffCheck, checkError });
        
        if (checkError || !staffCheck) {
          console.error('Staff member not found for email:', user.email);
          showNotification("Staff member record not found. Please contact administrator.", "error");
          setIsLoading(false);
          return;
        }
        
        // Update staff member as active
        const { data: updateData, error: updateError } = await supabase
          .from('staff_members')
          .update({ is_active: true })
          .eq('email', user.email)
          .select();

        console.log('Update result:', { updateData, updateError });

        if (updateError) {
          console.error('Error updating staff member:', updateError);
          showNotification("Failed to activate staff account. Please contact administrator.", "error");
          setIsLoading(false);
          return;
        }

        if (!updateData || updateData.length === 0) {
          console.error('Update returned no rows');
          showNotification("Failed to activate staff account. Please contact administrator.", "error");
          setIsLoading(false);
          return;
        }

        console.log('Staff member activated successfully:', updateData);
      }

      // Set success flag to prevent error message on sign out
      setPasswordSetSuccess(true);
      showNotification("Password set successfully! Redirecting to login...", "success");
      
      // Sign out the user to force them to login with their new password
      await supabase.auth.signOut();
      // Clear all localStorage and sessionStorage to ensure tokens are cleared
      localStorage.clear();
      sessionStorage.clear();
      
      // Redirect to admin login
      setTimeout(() => {
        navigate("/admin/login");
      }, 1500);
    } catch (error) {
      console.error('Error setting password:', error);
      showNotification("An unexpected error occurred", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">Set Up Your Password</h1>
          <p className="text-muted-foreground mt-2">Create a secure password for your account</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create Password</CardTitle>
            <CardDescription>
              Choose a strong password to secure your admin account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={errors.password ? "border-destructive" : ""}
                  required
                />
                {errors.password && (
                  <p className="text-sm font-medium text-destructive">{errors.password}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <PasswordInput
                  id="confirmPassword"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={errors.confirmPassword ? "border-destructive" : ""}
                  required
                />
                {errors.confirmPassword && (
                  <p className="text-sm font-medium text-destructive">{errors.confirmPassword}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Setting Password..." : "Set Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
