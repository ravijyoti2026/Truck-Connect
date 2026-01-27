import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Loader2, Check, X, FileText, Building2, Truck, ExternalLink, 
  Clock, Mail, User, DollarSign, TrendingUp, Phone
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Profile, Document, Load, Transaction } from "@shared/schema";

interface ProfileWithDocs extends Profile {
  documents: Document[];
}

export default function AdminPage() {
  const { toast } = useToast();
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<ProfileWithDocs | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const { data: pendingProfiles, isLoading: isPendingLoading } = useQuery<ProfileWithDocs[]>({
    queryKey: ['/api/admin/pending'],
  });

  const { data: allProfiles, isLoading: isProfilesLoading } = useQuery<Profile[]>({
    queryKey: ['/api/admin/profiles'],
  });

  const { data: allLoads, isLoading: isLoadsLoading } = useQuery<Load[]>({
    queryKey: ['/api/admin/loads'],
  });

  const { data: transactions, isLoading: isTransactionsLoading } = useQuery<Transaction[]>({
    queryKey: ['/api/admin/transactions'],
  });

  const { data: allDocuments, isLoading: isDocumentsLoading } = useQuery<Document[]>({
    queryKey: ['/api/admin/documents'],
  });

  const approveMutation = useMutation({
    mutationFn: async (profileId: number) => {
      await apiRequest("POST", `/api/admin/approve/${profileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/pending'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/profiles'] });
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
      queryClient.invalidateQueries({ queryKey: ['/api/admin/profiles'] });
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

  const drivers = allProfiles?.filter(p => p.role === 'driver') || [];
  const shippers = allProfiles?.filter(p => p.role === 'shipper') || [];
  
  const loadsDelivered = allLoads?.filter(l => l.status === 'delivered').length || 0;
  const loadsInProgress = allLoads?.filter(l => l.status === 'in_progress').length || 0;

  const totalRevenue = transactions?.reduce((sum, t) => sum + parseFloat(t.amount as string || '0'), 0) || 0;
  const totalCommission = transactions?.reduce((sum, t) => sum + parseFloat(t.commission as string || '0'), 0) || 0;

  const isLoading = isPendingLoading || isProfilesLoading || isLoadsLoading || isTransactionsLoading || isDocumentsLoading;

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
        <p className="text-muted-foreground mt-1">Monitor platform earnings, users, and documents</p>
      </div>

      <Tabs defaultValue="earnings" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="earnings" data-testid="tab-earnings">
            <DollarSign className="w-4 h-4 mr-1" />
            Earnings
          </TabsTrigger>
          <TabsTrigger value="drivers" data-testid="tab-drivers">
            <Truck className="w-4 h-4 mr-1" />
            Drivers ({drivers.length})
          </TabsTrigger>
          <TabsTrigger value="shippers" data-testid="tab-shippers">
            <Building2 className="w-4 h-4 mr-1" />
            Shippers ({shippers.length})
          </TabsTrigger>
          <TabsTrigger value="documents" data-testid="tab-documents">
            <FileText className="w-4 h-4 mr-1" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="pending" data-testid="tab-pending">
            <Clock className="w-4 h-4 mr-1" />
            Pending
            {pendingProfiles && pendingProfiles.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingProfiles.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Earnings Tab */}
        <TabsContent value="earnings" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card data-testid="card-platform-earnings">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-sm font-medium">Platform Earnings</CardTitle>
                <DollarSign className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">${totalCommission.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  15% commission from all completed loads
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-total-revenue">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-sm font-medium">Total Revenue Processed</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">${totalRevenue.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  From {transactions?.length || 0} completed transactions
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-driver-payouts">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                <CardTitle className="text-sm font-medium">Driver Payouts</CardTitle>
                <Truck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">${(totalRevenue - totalCommission).toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  85% of revenue paid to drivers
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Earnings Summary</CardTitle>
              <CardDescription>Breakdown of platform revenue and payouts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Load Statistics</h4>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>Total Loads Posted</span>
                    <span className="font-semibold">{allLoads?.length || 0}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>Loads Delivered</span>
                    <Badge className="bg-green-500">{loadsDelivered}</Badge>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>Loads In Progress</span>
                    <Badge variant="secondary">{loadsInProgress}</Badge>
                  </div>
                </div>
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">User Statistics</h4>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>Registered Drivers</span>
                    <span className="font-semibold">{drivers.length}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>Registered Shippers</span>
                    <span className="font-semibold">{shippers.length}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>Pending Approvals</span>
                    <Badge variant={pendingProfiles?.length ? "destructive" : "secondary"}>
                      {pendingProfiles?.length || 0}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Drivers Tab */}
        <TabsContent value="drivers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="w-5 h-5" />
                Registered Drivers
              </CardTitle>
              <CardDescription>All drivers on the platform with their details</CardDescription>
            </CardHeader>
            <CardContent>
              {drivers.length > 0 ? (
                <div className="space-y-4">
                  {drivers.map((driver) => (
                    <Card key={driver.id} className="border" data-testid={`driver-card-${driver.id}`}>
                      <CardContent className="pt-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="p-3 bg-orange-500/10 rounded-lg shrink-0">
                              <Truck className="w-6 h-6 text-orange-500" />
                            </div>
                            <div className="space-y-1">
                              <p className="font-semibold text-lg">{driver.companyName}</p>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="w-3.5 h-3.5" />
                                <span>{driver.email}</span>
                              </div>
                              {driver.phoneNumber && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>{driver.phoneNumber}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <Badge 
                            variant={driver.verificationStatus === 'verified' ? 'default' : 'secondary'}
                            className={driver.verificationStatus === 'verified' ? 'bg-green-500' : ''}
                          >
                            {driver.verificationStatus}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Truck className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">No Drivers Yet</p>
                  <p className="text-muted-foreground">Drivers will appear here once they register.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Shippers Tab */}
        <TabsContent value="shippers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Registered Shippers
              </CardTitle>
              <CardDescription>All shipping companies on the platform</CardDescription>
            </CardHeader>
            <CardContent>
              {shippers.length > 0 ? (
                <div className="space-y-4">
                  {shippers.map((shipper) => (
                    <Card key={shipper.id} className="border" data-testid={`shipper-card-${shipper.id}`}>
                      <CardContent className="pt-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="p-3 bg-blue-500/10 rounded-lg shrink-0">
                              <Building2 className="w-6 h-6 text-blue-500" />
                            </div>
                            <div className="space-y-1">
                              <p className="font-semibold text-lg">{shipper.companyName}</p>
                              {shipper.firstName && shipper.lastName && (
                                <div className="flex items-center gap-2 text-sm">
                                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                                  <span>{shipper.firstName} {shipper.lastName}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="w-3.5 h-3.5" />
                                <span>{shipper.email}</span>
                              </div>
                              {shipper.phoneNumber && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>{shipper.phoneNumber}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <Badge 
                            variant={shipper.verificationStatus === 'verified' ? 'default' : 'secondary'}
                            className={shipper.verificationStatus === 'verified' ? 'bg-green-500' : ''}
                          >
                            {shipper.verificationStatus}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Building2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">No Shippers Yet</p>
                  <p className="text-muted-foreground">Shippers will appear here once they register.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Uploaded Documents
              </CardTitle>
              <CardDescription>All verification documents uploaded by users</CardDescription>
            </CardHeader>
            <CardContent>
              {allDocuments && allDocuments.length > 0 ? (
                <div className="space-y-3">
                  {allDocuments.map((doc) => {
                    const owner = allProfiles?.find(p => p.userId === doc.userId);
                    return (
                      <div 
                        key={doc.id} 
                        className="flex flex-wrap items-center justify-between p-4 border rounded-lg gap-4"
                        data-testid={`document-row-${doc.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10 rounded-lg">
                            <FileText className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium capitalize">{doc.type.replace(/_/g, ' ')}</p>
                            <p className="text-sm text-muted-foreground">
                              {owner?.companyName || 'Unknown'} ({owner?.role || 'N/A'})
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={owner?.role === 'driver' ? 'outline' : 'default'}>
                            {owner?.role === 'driver' ? (
                              <><Truck className="w-3 h-3 mr-1" /> Driver</>
                            ) : (
                              <><Building2 className="w-3 h-3 mr-1" /> Shipper</>
                            )}
                          </Badge>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                            data-testid={`document-link-${doc.id}`}
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">No Documents Yet</p>
                  <p className="text-muted-foreground">Documents will appear here once users upload them.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pending Approval Tab */}
        <TabsContent value="pending" className="space-y-4">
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
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <span>{profile.phoneNumber}</span>
                      </div>
                    )}
                    {profile.firstName && profile.lastName && (
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span>{profile.firstName} {profile.lastName}</span>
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
        </TabsContent>
      </Tabs>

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
              <Label htmlFor="reject-reason">Reason (optional)</Label>
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter reason for rejection..."
                className="min-h-[100px]"
                data-testid="input-reject-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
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
