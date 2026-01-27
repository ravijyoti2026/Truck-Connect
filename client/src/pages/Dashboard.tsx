import { useState } from "react";
import { useProfile } from "@/hooks/use-profile";
import { useLoads } from "@/hooks/use-loads";
import { CreateLoadDialog } from "@/components/CreateLoadDialog";
import { LoadCard } from "@/components/LoadCard";
import { LoadSearchFilters } from "@/components/LoadSearchFilters";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, PackageX, Package, Truck, CheckCircle, DollarSign, TrendingUp, Clock } from "lucide-react";

import type { TruckType } from "@shared/schema";

interface SearchFilters {
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  radiusMiles: number;
  truckType?: TruckType;
}

export default function Dashboard() {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({ radiusMiles: 100 });
  
  // Only send filters when they are actually set (not undefined)
  const hasLocationFilters = searchFilters.originLat !== undefined || searchFilters.destinationLat !== undefined;
  const hasFilters = hasLocationFilters || searchFilters.truckType !== undefined;
  
  // Fetch loads based on role and search filters
  const { data: loads, isLoading: isLoadsLoading } = useLoads({ 
    role: profile?.role,
    ...(profile?.role === 'driver' && hasFilters ? {
      originLat: searchFilters.originLat,
      originLng: searchFilters.originLng,
      destinationLat: searchFilters.destinationLat,
      destinationLng: searchFilters.destinationLng,
      radiusMiles: searchFilters.radiusMiles,
      truckType: searchFilters.truckType,
    } : {})
  });

  if (isProfileLoading || isLoadsLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) return null; // Should be handled by layout/router guard

  // Calculate stats
  const postedLoads = loads?.filter(l => l.status === 'posted') || [];
  const inProgressLoads = loads?.filter(l => l.status === 'in_progress') || [];
  const deliveredLoads = loads?.filter(l => l.status === 'delivered') || [];
  
  const totalEarnings = deliveredLoads.reduce((sum, load) => {
    const price = parseFloat(load.price);
    // Drivers get 85% after commission
    return sum + (profile.role === 'driver' ? price * 0.85 : price);
  }, 0);

  const statsCards = profile.role === 'shipper' ? [
    { label: 'Posted Loads', value: postedLoads.length, icon: Package, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'In Transit', value: inProgressLoads.length, icon: Truck, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Delivered', value: deliveredLoads.length, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: 'Total Spent', value: `$${totalEarnings.toLocaleString()}`, icon: DollarSign, color: 'text-primary', bg: 'bg-primary/10' },
  ] : [
    { label: 'Available Loads', value: postedLoads.length, icon: Package, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Active Jobs', value: inProgressLoads.filter(l => l.driverId === profile.userId).length, icon: Truck, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Completed', value: deliveredLoads.filter(l => l.driverId === profile.userId).length, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: 'Total Earnings', value: `$${totalEarnings.toLocaleString()}`, icon: TrendingUp, color: 'text-primary', bg: 'bg-primary/10' },
  ];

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => (
          <Card key={index} className="hover-elevate transition-all duration-200">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold" data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  {stat.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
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
              <LoadSearchFilters onFiltersChange={setSearchFilters} />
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
