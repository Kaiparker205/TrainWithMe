import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Rank {
  id: string;
  name: string;
  minLevel: number;
  badge3DModelUrl: string | null;
}

export interface XPTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  createdAt: string;
}

export const useRanks = () => {
  return useQuery({
    queryKey: ["ranks"],
    queryFn: async (): Promise<Rank[]> => {
      const response = await fetch("/api/gamification/ranks");
      if (!response.ok) throw new Error("Failed to fetch ranks");
      return response.json();
    },
  });
};

export const useUserXP = () => {
  return useQuery({
    queryKey: ["user-xp"],
    queryFn: async () => {
      const response = await fetch("/api/profile");
      if (!response.ok) return null;
      const profile = await response.json();
      return {
        xp: profile.xp,
        level: profile.level,
        rank: profile.rank?.name || "Bronze",
      };
    },
  });
};

export const useXPTransactions = () => {
  return useQuery({
    queryKey: ["xp-transactions"],
    queryFn: async (): Promise<XPTransaction[]> => {
      const response = await fetch("/api/xp");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useAddXP = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ amount, reason }: { amount: number; reason: string }) => {
      const response = await fetch("/api/xp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, reason }),
      });
      if (!response.ok) throw new Error("Failed to add XP");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-xp"] });
      queryClient.invalidateQueries({ queryKey: ["xp-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};

export const calculateLevelProgress = (xp: number): number => {
  const xpInCurrentLevel = xp % 100;
  return (xpInCurrentLevel / 100) * 100;
};

export const getXPToNextLevel = (xp: number): number => {
  return 100 - (xp % 100);
};
