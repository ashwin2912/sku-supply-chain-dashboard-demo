import { useState, useEffect, useRef } from 'react';
import { Navigate, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNotification } from '@/hooks/useNotification';
import { Flag, CheckCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { signInSchema, signUpSchema, SignInData, SignUpData } from '@/lib/validation-schemas';

export default function AuthPage() {
  const { user, signIn, signUp, loading } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState('signin');
  const [showSignUpSuccess, setShowSignUpSuccess] = useState(false);
  const signInFormRef = useRef<HTMLFormElement>(null);
  const signUpFormRef = useRef<HTMLFormElement>(null);

  // Handle email verification confirmation
  useEffect(() => {
    const type = searchParams.get('type');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (type === 'signup') {
      if (error) {
        showNotification(`Email verification failed: ${errorDescription || error}`, 'error');
      } else {
        showNotification('Email verified successfully! You can now sign in.', 'success');
      }
    }
  }, [searchParams, showNotification]);

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    // Validate form data
    const validation = signInSchema.safeParse({ email, password });
    if (!validation.success) {
      const errors: Record<string, string> = {};
      validation.error.errors.forEach((error) => {
        if (error.path[0]) {
          errors[error.path[0] as string] = error.message;
        }
      });
      setFieldErrors(errors);
      setIsLoading(false);
      return;
    }

    const { error } = await signIn(email, password);

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        setFieldErrors({
          email: 'Invalid email or password',
          password: 'Invalid email or password'
        });
      } else {
        setFieldErrors({ email: error.message });
      }
      setIsLoading(false);
      return;
    }

    // Check if the user is using the wrong portal (admin/staff/warehouse-owner on supplier login)
    try {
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

        if (isAdmin || isStaff || isWarehouseOwner) {
          await supabase.auth.signOut();
          // Clear all localStorage and sessionStorage to ensure tokens are cleared
          localStorage.clear();
          sessionStorage.clear();

          let message =
            'You are trying to login with credentials that do not belong to a supplier account.';

          if (isAdmin || isStaff) {
            message =
              'You are trying to login with admin/staff credentials. Please use the Admin Login instead.';
          } else if (isWarehouseOwner) {
            message =
              'You are trying to login with a warehouse owner account. Please use the Warehouse Owner Login instead.';
          }
          
          // Only show a toast for wrong-portal logins (no inline email error)
          showNotification(message, 'error');
          setIsLoading(false);
          return;
        }

        // Check onboarding status via profiles.onboarding_complete
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_complete')
          .eq('user_id', userId)
          .single();

        showNotification('Welcome back!', 'success');
        setIsLoading(false);

        if (profile?.onboarding_complete) {
          navigate('/supplier-dashboard');
        } else {
          navigate('/onboarding');
        }
      }
    } catch (roleCheckError) {
      console.error('Error checking user role:', roleCheckError);
      // On error, redirect to onboarding as fallback
      showNotification('Welcome back!', 'success');
      setIsLoading(false);
      navigate('/onboarding');
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const companyName = formData.get('companyName') as string;
    const contactPerson = formData.get('contactPerson') as string;

    // Validate form data
    const validation = signUpSchema.safeParse({ 
      email, 
      password, 
      companyName, 
      contactPerson 
    });
    
    if (!validation.success) {
      const errors: Record<string, string> = {};
      validation.error.errors.forEach((error) => {
        if (error.path[0]) {
          errors[error.path[0] as string] = error.message;
        }
      });
      setFieldErrors(errors);
      setIsLoading(false);
      return;
    }

    const { error } = await signUp(email, password, {
      company_name: companyName,
      contact_person: contactPerson,
    });

    if (error) {
      if (error.message.includes('User already registered')) {
        setFieldErrors({ email: 'An account with this email already exists' });
      } else if (error.message.includes('Password')) {
        setFieldErrors({ password: error.message });
      } else {
        setFieldErrors({ email: error.message });
      }
    } else {
      // Reset the form after successful signup
      signUpFormRef.current?.reset();
      setFieldErrors({});
      // Switch to signin tab and show success message
      setActiveTab('signin');
      setShowSignUpSuccess(true);
    }

    setIsLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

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
          <CardHeader className="space-y-4">
            <CardTitle className="text-3xl font-bold text-center">Supplier Login</CardTitle>
          </CardHeader>
        <CardContent>
          {showSignUpSuccess && (
            <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center space-x-2 text-green-800 dark:text-green-200">
                <CheckCircle className="h-5 w-5" />
                <div>
                  <p className="font-medium">Account created successfully!</p>
                  <p className="text-sm">Please check your email to verify your account before signing in.</p>
                </div>
              </div>
            </div>
          )}
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="signin">
              <form ref={signInFormRef} onSubmit={handleSignIn} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="signin-email" className="text-sm font-medium">Username or Email</Label>
                  <Input
                    id="signin-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    className={`py-3 ${fieldErrors.email ? 'border-destructive' : ''}`}
                  />
                  {fieldErrors.email && (
                    <p className="text-sm text-destructive">{fieldErrors.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password" className="text-sm font-medium">Password</Label>
                  <PasswordInput
                    id="signin-password"
                    name="password"
                    placeholder="••••••••"
                    required
                    className={`py-3 ${fieldErrors.password ? 'border-destructive' : ''}`}
                  />
                  {fieldErrors.password && (
                    <p className="text-sm text-destructive">{fieldErrors.password}</p>
                  )}
                </div>
                <div className="flex items-center justify-end">
                  <Link to="/forgot-password" className="text-sm font-medium text-primary hover:text-primary/80">
                    Forgot Password?
                  </Link>
                </div>
                <Button 
                  type="submit" 
                  className="w-full py-3 font-medium" 
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Login"}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form ref={signUpFormRef} onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-email" className="text-sm font-medium">Email</Label>
                  <Input
                    id="signup-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    className={`py-3 ${fieldErrors.email ? 'border-destructive' : ''}`}
                  />
                  {fieldErrors.email && (
                    <p className="text-sm text-destructive">{fieldErrors.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password" className="text-sm font-medium">Password</Label>
                  <PasswordInput
                    id="signup-password"
                    name="password"
                    placeholder="••••••••"
                    required
                    className={`py-3 ${fieldErrors.password ? 'border-destructive' : ''}`}
                  />
                  {fieldErrors.password && (
                    <p className="text-sm text-destructive">{fieldErrors.password}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companyName" className="text-sm font-medium">Company Name</Label>
                  <Input
                    id="companyName"
                    name="companyName"
                    type="text"
                    placeholder="Enter your company name"
                    required
                    className={`py-3 ${fieldErrors.companyName ? 'border-destructive' : ''}`}
                  />
                  {fieldErrors.companyName && (
                    <p className="text-sm text-destructive">{fieldErrors.companyName}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPerson" className="text-sm font-medium">Contact Person</Label>
                  <Input
                    id="contactPerson"
                    name="contactPerson"
                    type="text"
                    placeholder="Enter contact person name"
                    required
                    className={`py-3 ${fieldErrors.contactPerson ? 'border-destructive' : ''}`}
                  />
                  {fieldErrors.contactPerson && (
                    <p className="text-sm text-destructive">{fieldErrors.contactPerson}</p>
                  )}
                </div>
                <Button 
                  type="submit" 
                  className="w-full py-3 font-medium" 
                  disabled={isLoading}
                >
                  {isLoading ? "Creating Account..." : "Create Account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      </main>
    </div>
  );
}