import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, CheckCircle, Mail, ArrowLeft } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";

export default function PendingApprovalPage() {
  const { data: profile } = useProfile();
  const { logout } = useAuth();

  const isRejected = profile?.verificationStatus === 'rejected';

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="max-w-lg w-full">
        <CardContent className="pt-8 pb-8 text-center space-y-6">
          {isRejected ? (
            <>
              <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto">
                <Mail className="w-10 h-10 text-red-500" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-bold text-red-500">Application Not Approved</h1>
                <p className="text-muted-foreground">
                  Unfortunately, your application for <strong>{profile?.companyName}</strong> was not approved at this time.
                </p>
                <p className="text-muted-foreground">
                  Please check your email for more details about the reason. If you believe this was a mistake, 
                  please contact our support team for assistance.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Clock className="w-10 h-10 text-primary animate-pulse" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-bold">Application Under Review</h1>
                <p className="text-muted-foreground">
                  Thank you for submitting your application for <strong>{profile?.companyName}</strong>!
                </p>
                <p className="text-muted-foreground">
                  Our team is reviewing your documents and information. You'll receive an email notification 
                  at <strong>{profile?.email}</strong> once your application has been processed.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-4 text-sm text-muted-foreground">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Documents received</span>
              </div>
            </>
          )}
          
          <div className="pt-4 border-t">
            <Button variant="ghost" onClick={() => logout()} data-testid="button-logout">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
