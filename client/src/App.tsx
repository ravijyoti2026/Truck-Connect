import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navigation, MobileHeader } from "@/components/Navigation";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import LandingPage from "@/pages/LandingPage";
import Dashboard from "@/pages/Dashboard";
import OnboardingPage from "@/pages/OnboardingPage";
import ProfilePage from "@/pages/ProfilePage";
import PaymentsPage from "@/pages/PaymentsPage";
import PlatformPage from "@/pages/PlatformPage";
import AdminPage from "@/pages/AdminPage";
import PendingApprovalPage from "@/pages/PendingApprovalPage";
import LoginErrorPage from "@/pages/LoginErrorPage";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, requireAdmin = false }: { component: React.ComponentType; requireAdmin?: boolean }) {
  const { user, isLoading } = useAuth();
  const { data: profile, isLoading: isProfileLoading, isFetching: isProfileFetching } = useProfile();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // 1. Not logged in -> Landing
    // 2. Logged in but no profile -> Onboarding
    // 3. Profile pending/rejected -> Pending approval page
    // 4. Admin route but not admin -> Dashboard
    // Wait for any fetching to complete before redirecting
    if (!isLoading && !user) {
      setLocation("/");
    } else if (!isLoading && user && !isProfileLoading && !isProfileFetching && !profile) {
      setLocation("/onboarding");
    } else if (!isLoading && user && !isProfileLoading && !isProfileFetching && profile) {
      // Check if user is pending or rejected
      if (profile.verificationStatus !== 'verified') {
        setLocation("/pending");
      }
      // Check if admin route but user is not admin or not authorized email
      else if (requireAdmin && (!user.isAdmin || user.email?.toLowerCase() !== 'ravikaushal4711@gmail.com')) {
        setLocation("/dashboard");
      }
    }
  }, [user, isLoading, profile, isProfileLoading, isProfileFetching, setLocation, requireAdmin]);

  if (isLoading || isProfileLoading || isProfileFetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null; // Redirect handled in effect

  // If user has no profile, showing loading state until redirect happens
  // prevents flash of protected content
  if (!profile) return null;

  // If not verified, show pending page
  if (profile.verificationStatus !== 'verified') return null;

  // If admin required but not admin or not authorized email
  if (requireAdmin && (!user.isAdmin || user.email?.toLowerCase() !== 'ravikaushal4711@gmail.com')) return null;

  return (
    <div className="flex min-h-screen bg-background">
      <Navigation />
      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        <MobileHeader />
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full">
            <Component />
          </div>
        </main>
      </div>
    </div>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/">
        {user ? <ProtectedRoute component={Dashboard} /> : <LandingPage />}
      </Route>
      
      <Route path="/onboarding">
        {user ? <OnboardingPage /> : <LandingPage />}
      </Route>

      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>

      <Route path="/payments">
        <ProtectedRoute component={PaymentsPage} />
      </Route>

      <Route path="/profile">
        <ProtectedRoute component={ProfilePage} />
      </Route>

      <Route path="/platform">
        <ProtectedRoute component={PlatformPage} />
      </Route>

      <Route path="/admin">
        <ProtectedRoute component={AdminPage} requireAdmin />
      </Route>

      <Route path="/pending">
        {user ? <PendingApprovalPage /> : <LandingPage />}
      </Route>

      <Route path="/login-error">
        <LoginErrorPage />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
