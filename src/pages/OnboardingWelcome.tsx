import { useNavigate } from "react-router-dom";
import { Flag, ArrowRight, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const OnboardingWelcome = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const handleGetStarted = () => {
    navigate("/onboarding/company-details");
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-primary">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Flag className="h-6 w-6 text-primary-foreground" />
              <span className="text-xl font-bold text-primary-foreground">Orbit</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-primary-foreground hover:bg-primary/80 hover:text-primary-foreground">
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-xl text-center">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-primary/10 mb-6">
              <Flag className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-4">
              Welcome to Orbit
            </h1>
            <p className="text-lg text-muted-foreground">
              Your gateway to the US market. Complete your company profile to get started with seamless supply chain management.
            </p>
          </div>

          <div className="space-y-4">
            <Button size="lg" onClick={handleGetStarted} className="w-full sm:w-auto">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <p className="text-sm text-muted-foreground">
              This will take about 5 minutes to complete
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default OnboardingWelcome;
