import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, DollarSign, Weight, Truck, ArrowRight, Loader2 } from "lucide-react";
import { type Load } from "@shared/schema";
import { useUpdateLoad } from "@/hooks/use-loads";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";
import { formatDistanceToNow } from "date-fns";
import { LoadDetailDialog } from "./LoadDetailDialog";

interface LoadCardProps {
  load: Load;
  isDashboard?: boolean;
}

export function LoadCard({ load, isDashboard = false }: LoadCardProps) {
  const { data: profile } = useProfile();
  const { user } = useAuth();
  const { mutate, isPending } = useUpdateLoad();

  const totalPrice = parseFloat(load.price?.toString() || "0");
  const driverPrice = totalPrice * 0.85;
  const displayPrice = profile?.role === "driver" ? driverPrice : totalPrice;

  const handleBookLoad = () => {
    if (!user) return;
    mutate({ 
      id: load.id, 
      status: "in_progress",
      driverId: user.id 
    });
  };

  const handleUpdateStatus = (status: "delivered" | "cancelled") => {
    mutate({ id: load.id, status });
  };

  const statusColors = {
    posted: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200",
    in_progress: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
    delivered: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200",
  };

  const statusLabel = {
    posted: "Open for Bids",
    in_progress: "In Transit",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  return (
    <Card className="hover:shadow-md transition-shadow duration-200 border-border/60">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex gap-2 items-center text-sm text-muted-foreground mb-1">
            <Badge variant="outline" className={`${statusColors[load.status]} border-0 font-medium`}>
              {statusLabel[load.status]}
            </Badge>
            <span>• Posted {formatDistanceToNow(new Date(load.createdAt || ""), { addSuffix: true })}</span>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold font-display text-primary flex items-center">
              <DollarSign className="w-5 h-5" />
              {displayPrice.toFixed(2)}
            </div>
            {profile?.role === "driver" && (
              <div className="text-xs text-muted-foreground">Your earnings</div>
            )}
            {profile?.role === "shipper" && (
              <div className="text-xs text-muted-foreground">Total cost</div>
            )}
          </div>
        </div>
        
        <div className="flex flex-col gap-2 mt-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span className="font-semibold text-lg">{load.origin}</span>
          </div>
          <div className="pl-[3px] border-l-2 border-dashed border-muted-foreground/30 h-4 ml-1" />
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="font-semibold text-lg">{load.destination}</span>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3 text-sm">
        <div className="bg-muted/50 p-3 rounded-lg space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Weight className="w-4 h-4" />
              <span>{load.weight.toLocaleString()} lbs</span>
            </div>
            {load.truckType && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Truck className="w-4 h-4" />
                <span>{load.truckType}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <span className="truncate text-xs">{load.cargoDetails}</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-0">
        {/* Driver Actions */}
        {profile?.role === "driver" && load.status === "posted" && (
          <Button 
            className="w-full" 
            onClick={handleBookLoad} 
            disabled={isPending}
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Book Load Now"}
          </Button>
        )}
        
        {profile?.role === "driver" && load.status === "in_progress" && (
          <Button 
            className="w-full bg-green-600 hover:bg-green-700 text-white" 
            onClick={() => handleUpdateStatus("delivered")} 
            disabled={isPending}
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Mark Delivered"}
          </Button>
        )}

        {/* Shipper Actions - View Load Details */}
        {profile?.role === "shipper" && (
          <div className="w-full flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {load.status === 'posted' ? 'Waiting for driver...' : 
               load.status === 'in_progress' ? 'Driver is en route' :
               load.status === 'delivered' ? 'Completed' : 'Cancelled'}
            </span>
            <LoadDetailDialog load={load} />
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
