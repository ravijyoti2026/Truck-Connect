import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useCreateLoad } from "@/hooks/use-loads";
import { useToast } from "@/hooks/use-toast";
import { Loader2, PackagePlus } from "lucide-react";
import { type InsertLoad } from "@shared/schema";

export function CreateLoadDialog() {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useCreateLoad();
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<InsertLoad>>({
    origin: "",
    destination: "",
    cargoDetails: "",
    weight: undefined,
    price: undefined,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.origin || !formData.destination || !formData.weight || !formData.price || !formData.cargoDetails) {
      toast({ title: "Error", description: "All fields are required", variant: "destructive" });
      return;
    }

    mutate({ origin: formData.origin!, destination: formData.destination!, cargoDetails: formData.cargoDetails!, weight: Number(formData.weight), price: formData.price?.toString() ?? "0" }, {
      onSuccess: () => {
        setOpen(false);
        setFormData({ origin: "", destination: "", cargoDetails: "", weight: undefined, price: undefined });
        toast({ title: "Success", description: "Load posted successfully" });
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
          <PackagePlus className="w-4 h-4" />
          Post New Load
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Post a New Load</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="origin">Origin</Label>
              <Input 
                id="origin" 
                placeholder="City, State" 
                value={formData.origin}
                onChange={(e) => setFormData({...formData, origin: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="destination">Destination</Label>
              <Input 
                id="destination" 
                placeholder="City, State" 
                value={formData.destination}
                onChange={(e) => setFormData({...formData, destination: e.target.value})}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="cargoDetails">Cargo Details</Label>
            <Textarea 
              id="cargoDetails" 
              placeholder="Describe the cargo..." 
              value={formData.cargoDetails}
              onChange={(e) => setFormData({...formData, cargoDetails: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="weight">Weight (lbs)</Label>
              <Input 
                id="weight" 
                type="number"
                placeholder="40000" 
                value={formData.weight || ""}
                onChange={(e) => setFormData({...formData, weight: parseInt(e.target.value) || 0})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Total Price ($)</Label>
              <Input 
                id="price" 
                type="number"
                placeholder="1500" 
                value={formData.price?.toString() || ""}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
              />
            </div>
          </div>

          {formData.price && parseFloat(formData.price) > 0 && (
            <div className="bg-muted/50 p-3 rounded-lg space-y-2 text-sm" data-testid="commission-breakdown">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total you pay:</span>
                <span className="font-medium">${parseFloat(formData.price).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform fee (15%):</span>
                <span className="font-medium text-orange-600">-${(parseFloat(formData.price) * 0.15).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-muted-foreground">Driver receives:</span>
                <span className="font-semibold text-green-600">${(parseFloat(formData.price) * 0.85).toFixed(2)}</span>
              </div>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Post Load
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
