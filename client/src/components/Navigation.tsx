import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { Button } from "@/components/ui/button";
import { 
  Truck, 
  LayoutDashboard, 
  Settings, 
  LogOut, 
  UserCircle,
  Wallet,
  BarChart3,
  ShieldCheck
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function Navigation() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { data: profile } = useProfile();

  if (!user) return null;

  return (
    <aside className="hidden md:flex flex-col w-64 border-r bg-card h-screen fixed left-0 top-0 z-50">
      <div className="p-6 border-b">
        <Link href="/" className="flex items-center gap-2 text-primary hover:opacity-80 transition-opacity">
          <div className="p-2 bg-primary rounded-lg text-primary-foreground">
            <Truck className="w-6 h-6" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-foreground">
            FreightFlow
          </span>
        </Link>
      </div>

      <div className="flex-1 py-6 px-4 space-y-2">
        <Link href="/">
          <Button 
            variant={location === "/" ? "secondary" : "ghost"} 
            className="w-full justify-start gap-3 text-base h-12 font-medium"
          >
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </Button>
        </Link>
        
        <Link href="/payments">
          <Button 
            variant={location === "/payments" ? "secondary" : "ghost"} 
            className="w-full justify-start gap-3 text-base h-12 font-medium"
          >
            <Wallet className="w-5 h-5" />
            Payments
          </Button>
        </Link>

        <Link href="/profile">
          <Button 
            variant={location === "/profile" ? "secondary" : "ghost"} 
            className="w-full justify-start gap-3 text-base h-12 font-medium"
          >
            <UserCircle className="w-5 h-5" />
            Profile
          </Button>
        </Link>

        <Link href="/platform">
          <Button 
            variant={location === "/platform" ? "secondary" : "ghost"} 
            className="w-full justify-start gap-3 text-base h-12 font-medium"
            data-testid="link-platform"
          >
            <BarChart3 className="w-5 h-5" />
            Platform Earnings
          </Button>
        </Link>

        {profile?.isAdmin && (
          <Link href="/admin">
            <Button 
              variant={location === "/admin" ? "secondary" : "ghost"} 
              className="w-full justify-start gap-3 text-base h-12 font-medium"
              data-testid="link-admin"
            >
              <ShieldCheck className="w-5 h-5" />
              Admin Dashboard
            </Button>
          </Link>
        )}
      </div>

      <div className="p-4 border-t bg-muted/20">
        <div className="flex items-center gap-3 mb-4 px-2">
          <Avatar>
            <AvatarImage src={user.profileImageUrl || undefined} />
            <AvatarFallback>{user.firstName?.[0]}{user.lastName?.[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-semibold truncate">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs text-muted-foreground truncate capitalize">
              {profile?.role || "User"}
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <header className="md:hidden h-16 border-b flex items-center px-4 bg-card sticky top-0 z-50">
      <Link href="/" className="flex items-center gap-2 text-primary">
        <div className="p-1.5 bg-primary rounded-md text-primary-foreground">
          <Truck className="w-5 h-5" />
        </div>
        <span className="font-display font-bold text-lg">FreightFlow</span>
      </Link>
    </header>
  );
}
