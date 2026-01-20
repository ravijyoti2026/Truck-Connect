import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Check, X, FileText, Building2, Truck, ExternalLink, Clock, Mail, User } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Profile, Document } from "@shared/schema";

interface ProfileWithDocs extends Profile {
  documents: Document[];
}

export default function AdminPage() {
  const { toast } = useToast();
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<ProfileWithDocs | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const { data: pendingProfiles, isLoading } = useQuery<ProfileWithDocs[]>({
    queryKey: ['/api/admin/pending'],
  });

  const approveMutation = useMutation({
    mutationFn: async (profileId: number) => {
      await apiRequest("POST", `/api/admin/approve/${profileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/pending'] });
      toast({ title: "Application Approved", description: "The user has been notified via email." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to approve application", variant: "destructive" });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ profileId, reason }: { profileId: number; reason?: string }) => {
      await apiRequest("POST", `/api/admin/reject/${profileId}`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/pending'] });
      setRejectDialogOpen(false);
      setRejectReason("");
      setSelectedProfile(null);
      toast({ title: "Application Rejected", description: "The user has been notified via email." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reject application", variant: "destructive" });
    }
  });

  const handleRejectClick = (profile: ProfileWithDocs) => {
    setSelectedProfile(profile);
    setRejectDialogOpen(true);
  };

  const handleRejectConfirm = () => {
    if (selectedProfile) {
      rejectMutation.mutate({ profileId: selectedProfile.id, reason: rejectReason || undefined });
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" data-testid="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-display font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Review and manage user applications</p>
      </div>

      <div className="grid gap-4">
        {pendingProfiles && pendingProfiles.length > 0 ? (
          pendingProfiles.map((profile) => (
            <Card key={profile.id} className="hover-elevate" data-testid={`application-card-${profile.id}`}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${profile.role === 'shipper' ? 'bg-blue-500/10' : 'bg-orange-500/10'}`}>
                      {profile.role === 'shipper' ? (
                        <Building2 className="w-5 h-5 text-blue-500" />
                      ) : (
                        <Truck className="w-5 h-5 text-orange-500" />
                      )}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{profile.companyName}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {profile.email || 'No email provided'}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      <Clock className="w-3 h-3 mr-1" />
                      Pending Review
                    </Badge>
                    <Badge variant={profile.role === 'shipper' ? 'default' : 'outline'}>
                      {profile.role === 'shipper' ? 'Shipper' : 'Driver'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-4 text-sm">
                  {profile.phoneNumber && (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Phone:</span>
                      <span>{profile.phoneNumber}</span>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-2">Uploaded Documents</h4>
                  <div className="flex flex-wrap gap-2">
                    {profile.documents.length > 0 ? (
                      profile.documents.map((doc) => (
                        <a
                          key={doc.id}
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md hover-elevate transition-colors text-sm"
                          data-testid={`document-link-${doc.id}`}
                        >
                          <FileText className="w-4 h-4" />
                          <span className="capitalize">{doc.type.replace(/_/g, ' ')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))
                    ) : (
                      <span className="text-muted-foreground text-sm">No documents uploaded</span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    onClick={() => handleRejectClick(profile)}
                    disabled={rejectMutation.isPending || approveMutation.isPending}
                    data-testid={`button-reject-${profile.id}`}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Reject
                  </Button>
                  <Button
                    onClick={() => approveMutation.mutate(profile.id)}
                    disabled={rejectMutation.isPending || approveMutation.isPending}
                    data-testid={`button-approve-${profile.id}`}
                  >
                    {approveMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 mr-1" />
                    )}
                    Approve
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Check className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p className="text-lg font-medium">All Caught Up!</p>
              <p className="text-muted-foreground">No pending applications to review.</p>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting {selectedProfile?.companyName}'s application. This will be sent to the applicant via email.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Rejection Reason (Optional)</Label>
              <Textarea
                id="reason"
                placeholder="Enter the reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                data-testid="input-reject-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)} data-testid="button-cancel-reject">
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleRejectConfirm}
              disabled={rejectMutation.isPending}
              data-testid="button-confirm-reject"
            >
              {rejectMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <X className="w-4 h-4 mr-1" />
              )}
              Reject Application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
