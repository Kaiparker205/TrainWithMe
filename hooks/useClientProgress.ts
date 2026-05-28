import { useQuery } from "@tanstack/react-query";

export interface ClientProgressData {
  clientId: string;
  clientName: string;
  avatar: string | null;
  rank: string | null;
  level: number;
  currentStreak: number;
  longestStreak: number;
  multiplier: number;
  totalWorkouts: number;
  recentProgress: any[];
}

export const useClientProgress = (clientId: string) => {
  return useQuery({
    queryKey: ["client-progress", clientId],
    queryFn: async (): Promise<ClientProgressData> => {
      const response = await fetch(`/api/coach/clients/${clientId}/progress`);
      if (!response.ok) throw new Error("Failed to fetch client progress");
      return response.json();
    },
    enabled: !!clientId,
  });
};

export const useAllClientsProgress = () => {
  return useQuery({
    queryKey: ["all-clients-progress"],
    queryFn: async () => {
      const response = await fetch("/api/coach/clients/progress/all");
      if (!response.ok) return [];
      return response.json();
    },
  });
};
