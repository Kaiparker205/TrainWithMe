import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export type TrainingLocation = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  latitude: number;
  longitude: number;
  address: string | null;
  imageUrl: string | null;
  zoneId: string | null;
  rating: number;
  reviewCount: number;
  createdAt: string;
};

export const useTrainingLocations = (category?: string) => {
  return useQuery({
    queryKey: ["training-locations", category],
    queryFn: async (): Promise<TrainingLocation[]> => {
      const url = category ? `/api/locations?category=${category}` : "/api/locations";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch locations");
      return response.json();
    },
  });
};

export const useNearbyCoaches = () => {
  return useQuery({
    queryKey: ["nearby-coaches"],
    queryFn: async () => {
      const response = await fetch("/api/locations/coaches/nearby");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useAddLocation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (location: any) => {
      const response = await fetch("/api/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(location),
      });
      if (!response.ok) throw new Error("Failed to add location");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-locations"] });
    },
  });
};
