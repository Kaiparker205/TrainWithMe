import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Achievement {
  id: string;
  name: string;
  description: string | null;
  descriptionFr: string | null;
  descriptionAr: string | null;
  iconUrl: string | null;
  category: string;
  requirement_type: string;
  requirement_value: number;
  xp_reward: number;
  rarity: string;
  createdAt: string;
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievementId: string;
  unlockedAt: string;
  achieved_at: string; // mapped for UI
  achievement?: Achievement;
}

export const RARITY_COLORS: Record<string, string> = {
  common: "text-gray-400 border-gray-400 bg-gray-400/10",
  rare: "text-blue-400 border-blue-400 bg-blue-400/10",
  epic: "text-purple-500 border-purple-500 bg-purple-500/10",
  legendary: "text-amber-400 border-amber-400 bg-amber-400/10",
};

export const RARITY_GLOW: Record<string, string> = {
  common: "",
  rare: "shadow-blue-400/20",
  epic: "shadow-purple-500/30",
  legendary: "shadow-amber-400/40 animate-pulse",
};

export const useAchievements = () => {
  return useQuery({
    queryKey: ["achievements"],
    queryFn: async () => {
      const response = await fetch("/api/achievements");
      if (!response.ok) throw new Error("Failed to fetch achievements");
      return response.json() as Promise<Achievement[]>;
    },
  });
};

export const useUserAchievements = (userId?: string) => {
  return useQuery({
    queryKey: ["user-achievements", userId],
    queryFn: async () => {
      const url = userId ? `/api/achievements/user?userId=${userId}` : "/api/achievements/user";
      const response = await fetch(url);
      if (!response.ok) {
        if (response.status === 401) return []; // Unauthorized means no achievements
        throw new Error("Failed to fetch user achievements");
      }
      return response.json() as Promise<UserAchievement[]>;
    },
  });
};

export const useEarnAchievement = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (achievementId: string) => {
      const response = await fetch("/api/achievements/earn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ achievementId }),
      });
      if (!response.ok) throw new Error("Failed to earn achievement");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-achievements"] });
      queryClient.invalidateQueries({ queryKey: ["user-xp"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["xp-transactions"] });
    },
  });
};

export const useAchievementProgress = () => {
  return useQuery({
    queryKey: ["achievement-progress"],
    queryFn: async () => {
      const res = await fetch("/api/achievements/progress");
      if (!res.ok) return {} as Record<string, number>;
      return res.json() as Promise<Record<string, number>>;
    },
  });
};

export const useCheckAndAwardAchievements = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/achievements/check", {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to check achievements");
      return response.json() as Promise<Achievement[]>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-achievements"] });
      queryClient.invalidateQueries({ queryKey: ["user-xp"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["xp-transactions"] });
    },
  });
};
