import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  MapPin, 
  DollarSign, 
  Weight, 
  Truck, 
  User, 
  Calendar,
  CheckCircle,
  Clock,
  Package,
  ArrowDown,
  Eye
} from "lucide-react";
import { type Load } from "@shared/schema";
import { formatDistanceToNow, format } from "date-fns";
import { useState } from "react";

interface LoadDetailDialogProps {
  load: Load;
}

export function LoadDetailDialog({ load }: LoadDetailDialogProps) {
  const [open, setOpen] = useState(false);

  const statusConfig = {
    posted: { 
      label: "Posted", 
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200",
      icon: Package,
      step: 1
    },
    in_progress: { 
      label: "In Transit", 
      color: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
      icon: Truck,
      step: 2
    },
    delivered: { 
      label: "Delivered", 
      color: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
      icon: CheckCircle,
      step: 3
    },
    cancelled: { 
      label: "Cancelled", 
      color: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200",
      icon: Clock,
      step: 0
    },
  };

  const currentStatus = statusConfig[load.status];
  const StatusIcon = currentStatus.icon;

  const steps = [
    { label: "Posted", step: 1, icon: Package },
    { label: "In Transit", step: 2, icon: Truck },
    { label: "Delivered", step: 3, icon: CheckCircle },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-view-load-${load.id}`}>
          <Eye className="w-4 h-4 mr-2" />
          View Details
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StatusIcon className="w-5 h-5" />
            Load #{load.id} Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className={`${currentStatus.color} border-0 font-medium`} data-testid={`badge-status-${load.id}`}>
              {currentStatus.label}
            </Badge>
            <div className="text-right">
              <div className="text-xl font-bold flex items-center" data-testid={`text-price-${load.id}`}>
                <DollarSign className="w-5 h-5" />
                {parseFloat(load.price).toFixed(2)}
              </div>
              <div className="text-xs text-muted-foreground">Total cost</div>
            </div>
          </div>

          {load.status !== 'cancelled' && (
            <div className="flex items-center justify-between gap-2" data-testid={`status-progress-${load.id}`}>
              {steps.map((step, idx) => {
                const StepIcon = step.icon;
                const isActive = currentStatus.step >= step.step;
                const isCurrent = currentStatus.step === step.step;
                
                return (
                  <div key={step.step} className="flex items-center flex-1">
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                        isActive 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted text-muted-foreground'
                      } ${isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''}`}>
                        <StepIcon className="w-5 h-5" />
                      </div>
                      <span className={`text-xs mt-2 ${isActive ? 'font-medium' : 'text-muted-foreground'}`}>
                        {step.label}
                      </span>
                    </div>
                    {idx < steps.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-2 ${
                        currentStatus.step > step.step ? 'bg-primary' : 'bg-muted'
                      }`} />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5 shrink-0" />
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Pickup Location</div>
                  <div className="font-medium" data-testid={`text-origin-${load.id}`}>{load.origin}</div>
                  {load.originLat && load.originLng && (
                    <a 
                      href={`https://www.google.com/maps?q=${load.originLat},${load.originLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground flex items-center gap-1"
                      data-testid={`link-origin-map-${load.id}`}
                    >
                      <MapPin className="w-3 h-3" />
                      View on Google Maps
                    </a>
                  )}
                </div>
              </div>

              <div className="flex justify-center">
                <ArrowDown className="w-4 h-4 text-muted-foreground" />
              </div>

              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 mt-1.5 shrink-0" />
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Delivery Location</div>
                  <div className="font-medium" data-testid={`text-destination-${load.id}`}>{load.destination}</div>
                  {load.destinationLat && load.destinationLng && (
                    <a 
                      href={`https://www.google.com/maps?q=${load.destinationLat},${load.destinationLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground flex items-center gap-1"
                      data-testid={`link-destination-map-${load.id}`}
                    >
                      <MapPin className="w-3 h-3" />
                      View on Google Maps
                    </a>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Weight className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Weight</span>
                </div>
                <div className="font-semibold" data-testid={`text-weight-${load.id}`}>{load.weight.toLocaleString()} lbs</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Package className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Cargo</span>
                </div>
                <div className="font-semibold truncate" data-testid={`text-cargo-${load.id}`}>{load.cargoDetails}</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Posted</span>
                </div>
                <div className="font-semibold text-sm">
                  {load.createdAt ? format(new Date(load.createdAt), 'MMM d, yyyy') : 'N/A'}
                </div>
                <div className="text-xs text-muted-foreground">
                  {load.createdAt ? formatDistanceToNow(new Date(load.createdAt), { addSuffix: true }) : ''}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <User className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Driver</span>
                </div>
                <div className="font-semibold text-sm" data-testid={`text-driver-${load.id}`}>
                  {load.driverId ? (
                    <span className="text-green-600 dark:text-green-400">Assigned</span>
                  ) : (
                    <span className="text-muted-foreground">Not assigned</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {load.status === 'in_progress' && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3" data-testid={`banner-in-transit-${load.id}`}>
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                <Truck className="w-4 h-4" />
                <span className="font-medium text-sm">Load is currently in transit</span>
              </div>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                A driver has picked up this load and is on the way to the destination.
              </p>
            </div>
          )}

          {load.status === 'delivered' && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3" data-testid={`banner-delivered-${load.id}`}>
              <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                <CheckCircle className="w-4 h-4" />
                <span className="font-medium text-sm">Load successfully delivered</span>
              </div>
              <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                This load has been delivered to its destination.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
