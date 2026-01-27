import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCreateProfile } from "@/hooks/use-profile";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Truck, Building2, Loader2, CheckCircle, Sparkles, Upload, FileText, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FileUpload {
  file: File;
  name: string;
}

export default function OnboardingPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { mutate, isPending } = useCreateProfile();
  const { toast } = useToast();

  const [role, setRole] = useState<"shipper" | "driver">("shipper");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [redirectProgress, setRedirectProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  
  // Shipper documents
  const [businessLicense, setBusinessLicense] = useState<FileUpload | null>(null);
  
  // Driver documents
  const [drivingLicense, setDrivingLicense] = useState<FileUpload | null>(null);
  const [companyInfo, setCompanyInfo] = useState<FileUpload | null>(null);
  
  const businessLicenseRef = useRef<HTMLInputElement>(null);
  const drivingLicenseRef = useRef<HTMLInputElement>(null);
  const companyInfoRef = useRef<HTMLInputElement>(null);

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

  const uploadDocument = async (file: File, type: string): Promise<boolean> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    
    try {
      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }
      
      return true;
    } catch (err) {
      console.error("Upload error:", err);
      return false;
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: FileUpload | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
      if (!allowedTypes.includes(file.type)) {
        toast({ title: "Invalid file", description: "Only JPG, PNG, and PDF files are allowed", variant: "destructive" });
        return;
      }
      // Validate file size (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "File too large", description: "Maximum file size is 10MB", variant: "destructive" });
        return;
      }
      setter({ file, name: file.name });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!companyName || !email || !phoneNumber) {
      toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
      return;
    }

    // Validate first name and last name for shippers
    if (role === "shipper" && (!firstName || !lastName)) {
      toast({ title: "Error", description: "Please enter your first and last name", variant: "destructive" });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({ title: "Invalid email", description: "Please enter a valid email address", variant: "destructive" });
      return;
    }

    // Validate required documents
    if (role === "shipper" && !businessLicense) {
      toast({ title: "Document required", description: "Please upload your business license", variant: "destructive" });
      return;
    }

    if (role === "driver" && !drivingLicense) {
      toast({ title: "Document required", description: "Please upload your driving license", variant: "destructive" });
      return;
    }

    mutate(
      { userId: user.id, role, firstName: role === "shipper" ? firstName : undefined, lastName: role === "shipper" ? lastName : undefined, companyName, email, phoneNumber },
      {
        onSuccess: async () => {
          // Upload documents after profile is created
          setIsUploading(true);
          let allUploadsSuccessful = true;
          
          try {
            if (role === "shipper" && businessLicense) {
              const success = await uploadDocument(businessLicense.file, "business_license");
              if (!success) {
                allUploadsSuccessful = false;
                toast({ title: "Upload Failed", description: "Failed to upload business license. Please try again.", variant: "destructive" });
              }
            }
            
            if (role === "driver") {
              if (drivingLicense) {
                const success = await uploadDocument(drivingLicense.file, "driving_license");
                if (!success) {
                  allUploadsSuccessful = false;
                  toast({ title: "Upload Failed", description: "Failed to upload driving license. Please try again.", variant: "destructive" });
                }
              }
              if (companyInfo) {
                const success = await uploadDocument(companyInfo.file, "company_info");
                if (!success) {
                  // Company info is optional, so just warn
                  toast({ title: "Upload Warning", description: "Failed to upload company documents. You can add them later.", variant: "destructive" });
                }
              }
            }
            
            // Only show success if all required uploads succeeded
            if (allUploadsSuccessful) {
              setShowSuccess(true);
            }
          } catch (err) {
            toast({ title: "Upload Error", description: "Failed to upload documents. Please try again.", variant: "destructive" });
          } finally {
            setIsUploading(false);
          }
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

            {role === "shipper" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input 
                    id="firstName" 
                    placeholder="John" 
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    data-testid="input-first-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input 
                    id="lastName" 
                    placeholder="Doe" 
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    data-testid="input-last-name"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="company">Company Name</Label>
              <Input 
                id="company" 
                placeholder="Acme Logistics Inc." 
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                data-testid="input-company-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input 
                id="email" 
                type="email"
                placeholder="you@company.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-email"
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

            {/* Document Upload Section */}
            <div className="space-y-4 pt-2 border-t">
              <Label className="text-base">Required Documents</Label>
              <p className="text-sm text-muted-foreground">
                Upload your verification documents (JPG, PNG, or PDF, max 10MB)
              </p>
              
              {role === "shipper" && (
                <div className="space-y-2">
                  <Label htmlFor="businessLicense">Business License *</Label>
                  <input
                    type="file"
                    ref={businessLicenseRef}
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(e) => handleFileChange(e, setBusinessLicense)}
                    data-testid="input-business-license"
                  />
                  {businessLicense ? (
                    <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                      <FileText className="w-4 h-4 text-primary" />
                      <span className="text-sm flex-1 truncate">{businessLicense.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setBusinessLicense(null);
                          if (businessLicenseRef.current) businessLicenseRef.current.value = "";
                        }}
                        data-testid="button-remove-business-license"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => businessLicenseRef.current?.click()}
                      data-testid="button-upload-business-license"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Business License
                    </Button>
                  )}
                </div>
              )}

              {role === "driver" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="drivingLicense">Driving License *</Label>
                    <input
                      type="file"
                      ref={drivingLicenseRef}
                      className="hidden"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => handleFileChange(e, setDrivingLicense)}
                      data-testid="input-driving-license"
                    />
                    {drivingLicense ? (
                      <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                        <FileText className="w-4 h-4 text-primary" />
                        <span className="text-sm flex-1 truncate">{drivingLicense.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setDrivingLicense(null);
                            if (drivingLicenseRef.current) drivingLicenseRef.current.value = "";
                          }}
                          data-testid="button-remove-driving-license"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => drivingLicenseRef.current?.click()}
                        data-testid="button-upload-driving-license"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Driving License
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="companyInfo">Company Information (Optional)</Label>
                    <p className="text-xs text-muted-foreground">
                      If you work for a trucking company, upload their business documents
                    </p>
                    <input
                      type="file"
                      ref={companyInfoRef}
                      className="hidden"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => handleFileChange(e, setCompanyInfo)}
                      data-testid="input-company-info"
                    />
                    {companyInfo ? (
                      <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                        <FileText className="w-4 h-4 text-primary" />
                        <span className="text-sm flex-1 truncate">{companyInfo.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setCompanyInfo(null);
                            if (companyInfoRef.current) companyInfoRef.current.value = "";
                          }}
                          data-testid="button-remove-company-info"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => companyInfoRef.current?.click()}
                        data-testid="button-upload-company-info"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Company Documents
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>

            <Button type="submit" className="w-full h-11 text-base" disabled={isPending || isUploading}>
              {(isPending || isUploading) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {isUploading ? "Uploading Documents..." : "Complete Setup"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
