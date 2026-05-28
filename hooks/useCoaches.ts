import { useQuery } from "@tanstack/react-query";

export interface Coach {
  id: string;
  userId: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isVip: boolean | null;
  isVerified: boolean | null;
  rating: number | string | null;
  totalReviews: number | null;
  hourlyRate: number | string | null;
  specialties: string[] | null;
  fitnessLevel: string | null;
  yearsExperience: number | null;
}

export const useCoaches = (search?: string, specialty?: string) => {
  return useQuery<Coach[]>({
    queryKey: ["coaches", search, specialty],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (specialty && specialty !== "all") params.append("specialty", specialty);
      
      const url = `/api/coaches?${params.toString()}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch coaches");
      return response.json();
    },
  });
};
