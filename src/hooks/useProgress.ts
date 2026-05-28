import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Progress {
  id: string;
  userId: string;
  category: string;
  value: number;
  unit: string;
  notes: string | null;
  recordedAt: string;
}

export const useProgress = () => {
  return useQuery({
    queryKey: ["progress"],
    queryFn: async (): Promise<Progress[]> => {
      const response = await fetch("/api/progress");
      if (!response.ok) {
        if (response.status === 401) return [];
        throw new Error("Failed to fetch progress logs");
      }
      return response.json();
    },
  });
};

export const useAddProgress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (progress: { 
      category: string; 
      value: number; 
      unit: string; 
      notes?: string 
    }) => {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(progress),
      });
      if (!response.ok) throw new Error("Failed to record progress");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["progress"] });
      queryClient.invalidateQueries({ queryKey: ["workout-streak"] });
      queryClient.invalidateQueries({ queryKey: ["streak-milestones"] });
      queryClient.invalidateQueries({ queryKey: ["user-xp"] });
      queryClient.invalidateQueries({ queryKey: ["xp-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};
