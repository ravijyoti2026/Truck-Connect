import { useProfile } from "@/hooks/use-profile";
import { useLoads } from "@/hooks/use-loads";
import { CreateLoadDialog } from "@/components/CreateLoadDialog";
import { LoadCard } from "@/components/LoadCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, PackageX } from "lucide-react";

export default function Dashboard() {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  
  // Fetch loads based on role
  // If Shipper: show 'my loads' (posted by me)
  // If Driver: show 'available loads' (posted by anyone, not assigned) AND 'my active jobs'
  const { data: loads, isLoading: isLoadsLoading } = useLoads({ 
    role: profile?.role 
  });

  if (isProfileLoading || isLoadsLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) return null; // Should be handled by layout/router guard

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {profile.companyName}
          </p>
        </div>
        {profile.role === 'shipper' && <CreateLoadDialog />}
      </div>

      <Tabs defaultValue={profile.role === 'shipper' ? 'active' : 'available'} className="w-full">
        <TabsList className="mb-6">
          {profile.role === 'shipper' ? (
            <>
              <TabsTrigger value="active">Active Loads</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </>
          ) : (
            <>
              <TabsTrigger value="available">Available Loads</TabsTrigger>
              <TabsTrigger value="my-jobs">My Active Jobs</TabsTrigger>
            </>
          )}
        </TabsList>

        {profile.role === 'shipper' ? (
          <>
            <TabsContent value="active" className="mt-0">
              <LoadsGrid 
                loads={loads?.filter(l => ['posted', 'in_progress'].includes(l.status))} 
                emptyMessage="No active loads. Post a new one to get started!"
              />
            </TabsContent>
            <TabsContent value="history" className="mt-0">
              <LoadsGrid 
                loads={loads?.filter(l => ['delivered', 'cancelled'].includes(l.status))} 
                emptyMessage="No load history yet."
              />
            </TabsContent>
          </>
        ) : (
          <>
            <TabsContent value="available" className="mt-0">
              <LoadsGrid 
                loads={loads?.filter(l => l.status === 'posted')} 
                emptyMessage="No loads available right now. Check back later."
              />
            </TabsContent>
            <TabsContent value="my-jobs" className="mt-0">
              <LoadsGrid 
                loads={loads?.filter(l => l.status === 'in_progress' && l.driverId === profile.userId)} 
                emptyMessage="You don't have any active jobs."
              />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}

function LoadsGrid({ loads, emptyMessage }: { loads: any[] | undefined, emptyMessage: string }) {
  if (!loads || loads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground border-2 border-dashed rounded-xl bg-muted/10">
        <PackageX className="w-12 h-12 mb-4 opacity-50" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {loads.map((load) => (
        <LoadCard key={load.id} load={load} isDashboard />
      ))}
    </div>
  );
}
