import { useQuery } from "@tanstack/react-query";

export interface SportZone {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
}

export const useSportZones = (category?: string) => {
  return useQuery({
    queryKey: ["sport-zones", category],
    queryFn: async (): Promise<SportZone[]> => {
      const url = category ? `/api/zones?category=${category}` : "/api/zones";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch sport zones");
      return response.json();
    },
  });
};

export const useZoneById = (id: string) => {
  return useQuery({
    queryKey: ["sport-zone", id],
    queryFn: async (): Promise<SportZone> => {
      const response = await fetch(`/api/zones/${id}`);
      if (!response.ok) throw new Error("Failed to fetch sport zone");
      return response.json();
    },
    enabled: !!id,
  });
};
