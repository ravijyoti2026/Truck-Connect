import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, Mail, Phone, Building } from "lucide-react";

export default function ProfilePage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();

  if (isLoading || !user) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) return <div>Profile not found</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <h1 className="text-3xl font-display font-bold">Profile Settings</h1>
      
      <Card>
        <CardHeader className="flex flex-row items-center gap-4 pb-4 border-b">
          <Avatar className="w-20 h-20 border-2 border-background shadow-lg">
            <AvatarImage src={user.profileImageUrl || undefined} />
            <AvatarFallback className="text-xl">{user.firstName?.[0]}{user.lastName?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-2xl">{user.firstName} {user.lastName}</CardTitle>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="capitalize">{profile.role}</Badge>
              <span className="text-sm text-muted-foreground">Member since {new Date().getFullYear()}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Building className="w-4 h-4" />
                Company
              </div>
              <p className="text-lg">{profile.companyName}</p>
            </div>
            
            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Phone className="w-4 h-4" />
                Phone
              </div>
              <p className="text-lg">{profile.phoneNumber}</p>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email
              </div>
              <p className="text-lg">{user.email}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
