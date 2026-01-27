import { useState } from "react";
import { PlacesAutocomplete } from "./PlacesAutocomplete";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Navigation, Search, X, Truck } from "lucide-react";
import { TRUCK_TYPES, type TruckType } from "@shared/schema";

interface SearchFilters {
  originLat?: number;
  originLng?: number;
  originName?: string;
  destinationLat?: number;
  destinationLng?: number;
  destinationName?: string;
  radiusMiles: number;
  truckType?: TruckType;
}

interface LoadSearchFiltersProps {
  onFiltersChange: (filters: SearchFilters) => void;
}

export function LoadSearchFilters({ onFiltersChange }: LoadSearchFiltersProps) {
  const [originName, setOriginName] = useState("");
  const [originLat, setOriginLat] = useState<number | undefined>();
  const [originLng, setOriginLng] = useState<number | undefined>();
  
  const [destinationName, setDestinationName] = useState("");
  const [destinationLat, setDestinationLat] = useState<number | undefined>();
  const [destinationLng, setDestinationLng] = useState<number | undefined>();
  
  const [radiusMiles, setRadiusMiles] = useState(100);
  const [truckType, setTruckType] = useState<TruckType | undefined>();
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const handleOriginChange = (value: string, lat?: number, lng?: number) => {
    setOriginName(value);
    setOriginLat(lat);
    setOriginLng(lng);
  };

  const handleDestinationChange = (value: string, lat?: number, lng?: number) => {
    setDestinationName(value);
    setDestinationLat(lat);
    setDestinationLng(lng);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOriginLat(position.coords.latitude);
        setOriginLng(position.coords.longitude);
        setOriginName("My Current Location");
        setIsGettingLocation(false);
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("Unable to get your location. Please enter it manually.");
        setIsGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearch = () => {
    onFiltersChange({
      originLat,
      originLng,
      originName,
      destinationLat,
      destinationLng,
      destinationName,
      radiusMiles,
      truckType,
    });
  };

  const handleClear = () => {
    setOriginName("");
    setOriginLat(undefined);
    setOriginLng(undefined);
    setDestinationName("");
    setDestinationLat(undefined);
    setDestinationLng(undefined);
    setRadiusMiles(100);
    setTruckType(undefined);
    onFiltersChange({ radiusMiles: 100 });
  };

  const hasFilters = originLat !== undefined || destinationLat !== undefined || truckType !== undefined;

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2">
            <Search className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Search Loads</h3>
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Pickup Location</Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <PlacesAutocomplete
                    value={originName}
                    onChange={handleOriginChange}
                    placeholder="Enter pickup city..."
                    data-testid="search-origin"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleUseMyLocation}
                  disabled={isGettingLocation}
                  title="Use my location"
                  data-testid="button-use-location"
                >
                  <Navigation className={`w-4 h-4 ${isGettingLocation ? 'animate-pulse' : ''}`} />
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Delivery Location</Label>
              <PlacesAutocomplete
                value={destinationName}
                onChange={handleDestinationChange}
                placeholder="Enter delivery city..."
                data-testid="search-destination"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Truck className="w-4 h-4" />
              Truck Type
            </Label>
            <Select 
              value={truckType || ""} 
              onValueChange={(value) => setTruckType(value === "" ? undefined : value as TruckType)}
            >
              <SelectTrigger data-testid="select-filter-truck-type">
                <SelectValue placeholder="Any truck type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any truck type</SelectItem>
                {TRUCK_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label>Search Radius</Label>
              <span className="text-sm text-muted-foreground font-medium">
                {radiusMiles} miles
              </span>
            </div>
            <Slider
              value={[radiusMiles]}
              onValueChange={(values) => setRadiusMiles(values[0])}
              min={10}
              max={500}
              step={10}
              className="w-full"
              data-testid="slider-radius"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>10 mi</span>
              <span>250 mi</span>
              <span>500 mi</span>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={handleSearch} className="flex-1" data-testid="button-search">
              <Search className="w-4 h-4 mr-2" />
              Search Loads
            </Button>
            {hasFilters && (
              <Button variant="outline" onClick={handleClear} data-testid="button-clear-filters">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
