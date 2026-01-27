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
  Clock, Mail, User, DollarSign, Package, TrendingUp, Users
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Profile, Document, Load, Transaction } from "@shared/schema";

interface ProfileWithDocs extends Profile {
  documents: Document[];
}

interface AdminStats {
  totalDrivers: number;
  totalShippers: number;
  loadsPosted: number;
  loadsInProgress: number;
  loadsDelivered: number;
  loadsCancelled: number;
  totalRevenue: number;
  totalCommission: number;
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

  // Calculate stats
  const drivers = allProfiles?.filter(p => p.role === 'driver') || [];
  const shippers = allProfiles?.filter(p => p.role === 'shipper') || [];
  
  const loadsPosted = allLoads?.filter(l => l.status === 'posted').length || 0;
  const loadsInProgress = allLoads?.filter(l => l.status === 'in_progress').length || 0;
  const loadsDelivered = allLoads?.filter(l => l.status === 'delivered').length || 0;
  const loadsCancelled = allLoads?.filter(l => l.status === 'cancelled').length || 0;

  const totalRevenue = transactions?.reduce((sum, t) => sum + parseFloat(t.amount as string || '0'), 0) || 0;
  const totalCommission = transactions?.reduce((sum, t) => sum + parseFloat(t.commission as string || '0'), 0) || 0;

  const isLoading = isPendingLoading || isProfilesLoading || isLoadsLoading || isTransactionsLoading;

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
        <p className="text-muted-foreground mt-1">Manage users, loads, and platform earnings</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-total-drivers">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Total Drivers</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{drivers.length}</div>
            <p className="text-xs text-muted-foreground">
              {drivers.filter(d => d.verificationStatus === 'verified').length} verified
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-total-shippers">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Total Companies</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shippers.length}</div>
            <p className="text-xs text-muted-foreground">
              {shippers.filter(s => s.verificationStatus === 'verified').length} verified
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-total-loads">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Total Loads</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allLoads?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              {loadsDelivered} delivered, {loadsInProgress} in progress
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-platform-earnings">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
            <CardTitle className="text-sm font-medium">Platform Earnings</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalCommission.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              15% of ${totalRevenue.toFixed(2)} total
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="drivers" data-testid="tab-drivers">Drivers</TabsTrigger>
          <TabsTrigger value="companies" data-testid="tab-companies">Companies</TabsTrigger>
          <TabsTrigger value="loads" data-testid="tab-loads">Loads</TabsTrigger>
          <TabsTrigger value="pending" data-testid="tab-pending">
            Pending Approval
            {pendingProfiles && pendingProfiles.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingProfiles.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Load Status Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Available</span>
                  <Badge variant="outline">{loadsPosted}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">In Transit</span>
                  <Badge variant="secondary">{loadsInProgress}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Delivered</span>
                  <Badge className="bg-green-500">{loadsDelivered}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Cancelled</span>
                  <Badge variant="destructive">{loadsCancelled}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Revenue Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total Load Value</span>
                  <span className="font-semibold">${totalRevenue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Platform Commission (15%)</span>
                  <span className="font-semibold text-green-600">${totalCommission.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Driver Payouts</span>
                  <span className="font-semibold">${(totalRevenue - totalCommission).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center border-t pt-2">
                  <span className="text-muted-foreground">Total Transactions</span>
                  <span className="font-semibold">{transactions?.length || 0}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Drivers Tab */}
        <TabsContent value="drivers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="w-5 h-5" />
                Driver List ({drivers.length})
              </CardTitle>
              <CardDescription>All registered drivers on the platform</CardDescription>
            </CardHeader>
            <CardContent>
              {drivers.length > 0 ? (
                <div className="space-y-3">
                  {drivers.map((driver) => (
                    <div 
                      key={driver.id} 
                      className="flex flex-wrap items-center justify-between p-4 border rounded-lg gap-4"
                      data-testid={`driver-row-${driver.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-orange-500/10 rounded-lg">
                          <Truck className="w-5 h-5 text-orange-500" />
                        </div>
                        <div>
                          <p className="font-medium">{driver.companyName}</p>
                          <p className="text-sm text-muted-foreground">{driver.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={driver.verificationStatus === 'verified' ? 'default' : 'secondary'}>
                          {driver.verificationStatus}
                        </Badge>
                        <span className="text-sm text-muted-foreground">{driver.phoneNumber}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No drivers registered yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Companies Tab */}
        <TabsContent value="companies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Company List ({shippers.length})
              </CardTitle>
              <CardDescription>All registered shippers on the platform</CardDescription>
            </CardHeader>
            <CardContent>
              {shippers.length > 0 ? (
                <div className="space-y-3">
                  {shippers.map((shipper) => (
                    <div 
                      key={shipper.id} 
                      className="flex flex-wrap items-center justify-between p-4 border rounded-lg gap-4"
                      data-testid={`shipper-row-${shipper.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                          <Building2 className="w-5 h-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="font-medium">{shipper.companyName}</p>
                          <p className="text-sm text-muted-foreground">
                            {shipper.firstName && shipper.lastName 
                              ? `${shipper.firstName} ${shipper.lastName} - ` 
                              : ''
                            }
                            {shipper.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={shipper.verificationStatus === 'verified' ? 'default' : 'secondary'}>
                          {shipper.verificationStatus}
                        </Badge>
                        <span className="text-sm text-muted-foreground">{shipper.phoneNumber}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No companies registered yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Loads Tab */}
        <TabsContent value="loads" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                All Loads ({allLoads?.length || 0})
              </CardTitle>
              <CardDescription>Complete list of all loads on the platform</CardDescription>
            </CardHeader>
            <CardContent>
              {allLoads && allLoads.length > 0 ? (
                <div className="space-y-3">
                  {allLoads.map((load) => (
                    <div 
                      key={load.id} 
                      className="flex flex-wrap items-center justify-between p-4 border rounded-lg gap-4"
                      data-testid={`load-row-${load.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{load.origin} → {load.destination}</p>
                        <p className="text-sm text-muted-foreground">{load.cargoDetails} - {load.weight} lbs</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-green-600">${Number(load.price).toFixed(2)}</span>
                        <Badge 
                          variant={
                            load.status === 'posted' ? 'outline' :
                            load.status === 'in_progress' ? 'secondary' :
                            load.status === 'delivered' ? 'default' : 'destructive'
                          }
                        >
                          {load.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No loads created yet</p>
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
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Phone:</span>
                        <span>{profile.phoneNumber}</span>
                      </div>
                    )}
                    {profile.firstName && profile.lastName && (
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Contact:</span>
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
