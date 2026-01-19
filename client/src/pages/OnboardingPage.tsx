import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCreateProfile } from "@/hooks/use-profile";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Truck, Building2, Loader2, CheckCircle, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function OnboardingPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { mutate, isPending } = useCreateProfile();
  const { toast } = useToast();

  const [role, setRole] = useState<"shipper" | "driver">("shipper");
  const [companyName, setCompanyName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [redirectProgress, setRedirectProgress] = useState(0);

  useEffect(() => {
    if (showSuccess) {
      const interval = setInterval(() => {
        setRedirectProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setLocation("/dashboard");
            return 100;
          }
          return prev + 5;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [showSuccess, setLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!companyName || !phoneNumber) {
      toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
      return;
    }

    mutate(
      { userId: user.id, role, companyName, phoneNumber },
      {
        onSuccess: () => {
          setShowSuccess(true);
        },
        onError: (err) => {
          toast({ title: "Error", description: err.message, variant: "destructive" });
        },
      }
    );
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full shadow-2xl border-primary/10 overflow-hidden">
          <CardContent className="p-8">
            <div className="flex flex-col items-center text-center space-y-6 animate-in fade-in zoom-in duration-500">
              <div className="relative">
                <div className="absolute inset-0 bg-green-500/20 rounded-full animate-ping" />
                <div className="relative bg-green-500/10 p-6 rounded-full">
                  <CheckCircle className="w-16 h-16 text-green-500" />
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="w-5 h-5 text-yellow-500" />
                  <h2 className="text-2xl font-display font-bold">Welcome Aboard!</h2>
                  <Sparkles className="w-5 h-5 text-yellow-500" />
                </div>
                <p className="text-muted-foreground">
                  Your profile has been created successfully
                </p>
              </div>

              <div className="bg-muted/50 rounded-xl p-4 w-full space-y-2">
                <div className="flex items-center gap-3">
                  {role === 'shipper' ? (
                    <Building2 className="w-5 h-5 text-primary" />
                  ) : (
                    <Truck className="w-5 h-5 text-primary" />
                  )}
                  <div className="text-left">
                    <p className="font-medium">{companyName}</p>
                    <p className="text-sm text-muted-foreground capitalize">{role}</p>
                  </div>
                </div>
              </div>

              <div className="w-full space-y-2">
                <p className="text-sm text-muted-foreground">
                  Redirecting to your dashboard...
                </p>
                <Progress value={redirectProgress} className="h-2" />
              </div>

              <Button 
                onClick={() => setLocation("/dashboard")} 
                className="w-full"
                data-testid="button-go-to-dashboard"
              >
                Go to Dashboard Now
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="max-w-md w-full shadow-2xl border-primary/10">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit mb-2">
            <Truck className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-display">Welcome to FreightFlow</CardTitle>
          <CardDescription>
            Let's set up your profile to get started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <Label className="text-base">I am a...</Label>
              <RadioGroup 
                defaultValue="shipper" 
                value={role} 
                onValueChange={(val) => setRole(val as "shipper" | "driver")}
                className="grid grid-cols-2 gap-4"
              >
                <div>
                  <RadioGroupItem value="shipper" id="shipper" className="peer sr-only" />
                  <Label
                    htmlFor="shipper"
                    className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
                  >
                    <Building2 className="mb-3 h-6 w-6" />
                    Shipper
                  </Label>
                </div>
                <div>
                  <RadioGroupItem value="driver" id="driver" className="peer sr-only" />
                  <Label
                    htmlFor="driver"
                    className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
                  >
                    <Truck className="mb-3 h-6 w-6" />
                    Driver
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">Company Name</Label>
              <Input 
                id="company" 
                placeholder="Acme Logistics Inc." 
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input 
                id="phone" 
                placeholder="(555) 123-4567" 
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full h-11 text-base" disabled={isPending}>
              {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Complete Setup
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
