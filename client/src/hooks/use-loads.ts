import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertLoad } from "@shared/schema";

import type { TruckType } from "@shared/schema";

interface LoadFilters {
  status?: "posted" | "in_progress" | "delivered" | "cancelled";
  role?: "shipper" | "driver" | "admin";
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  radiusMiles?: number;
  truckType?: TruckType;
}

export function useLoads(filters?: LoadFilters) {
  const queryKey = [api.loads.list.path, filters?.status, filters?.role, filters?.originLat, filters?.originLng, filters?.destinationLat, filters?.destinationLng, filters?.radiusMiles, filters?.truckType];
  
  return useQuery({
    queryKey,
    queryFn: async () => {
      let url = api.loads.list.path;
      const params = new URLSearchParams();
      if (filters?.status) params.append("status", filters.status);
      if (filters?.role) params.append("role", filters.role);
      if (filters?.originLat !== undefined) params.append("originLat", String(filters.originLat));
      if (filters?.originLng !== undefined) params.append("originLng", String(filters.originLng));
      if (filters?.destinationLat !== undefined) params.append("destinationLat", String(filters.destinationLat));
      if (filters?.destinationLng !== undefined) params.append("destinationLng", String(filters.destinationLng));
      if (filters?.radiusMiles !== undefined) params.append("radiusMiles", String(filters.radiusMiles));
      if (filters?.truckType) params.append("truckType", filters.truckType);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch loads");
      return api.loads.list.responses[200].parse(await res.json());
    },
  });
}

export function useLoad(id: number) {
  return useQuery({
    queryKey: [api.loads.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.loads.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch load");
      return api.loads.get.responses[200].parse(await res.json());
    },
  });
}

interface CreateLoadData {
  origin: string;
  destination: string;
  cargoDetails: string;
  weight: number;
  price: string;
  truckType?: TruckType;
  originLat?: string;
  originLng?: string;
  destinationLat?: string;
  destinationLng?: string;
}

export function useCreateLoad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateLoadData) => {
      const payload = {
        origin: data.origin,
        destination: data.destination,
        cargoDetails: data.cargoDetails,
        weight: Number(data.weight),
        price: String(data.price),
        truckType: data.truckType,
        originLat: data.originLat,
        originLng: data.originLng,
        destinationLat: data.destinationLat,
        destinationLng: data.destinationLng,
      };
      
      const res = await fetch(api.loads.create.path, {
        method: api.loads.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(JSON.stringify(error));
      }
      return api.loads.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.loads.list.path] });
    },
  });
}

export function useUpdateLoad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertLoad> & { status?: string, driverId?: string }) => {
      const url = buildUrl(api.loads.update.path, { id });
      
      const res = await fetch(url, {
        method: api.loads.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update load");
      return api.loads.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.loads.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.loads.get.path] });
    },
  });
}
