import { useQuery } from "@tanstack/react-query";

export interface LeaderboardEntry {
  rank: number;
  userId?: string;
  id?: string;
  name?: string;
  title?: string;
  avatar?: string | null;
  rankTitle?: string;
  level?: number;
  xp?: number;
  rating?: number;
  reviews?: number;
  clients?: number;
  members?: number;
  leader?: string;
  currentStreak?: number;
  longestStreak?: number;
  multiplier?: number;
  startDate?: string;
  guildName?: string;
  guildIcon?: string | null;
  participants?: number;
  type?: string;
  xpReward?: number;
}

export const useTopAthletes = (limit = 10) => {
  return useQuery({
    queryKey: ["leaderboard", "athletes", limit],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const response = await fetch(`/api/leaderboard/athletes?limit=${limit}`);
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useTopCoaches = (limit = 10) => {
  return useQuery({
    queryKey: ["leaderboard", "coaches", limit],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const response = await fetch(`/api/leaderboard/coaches?limit=${limit}`);
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useTopGuilds = (limit = 10) => {
  return useQuery({
    queryKey: ["leaderboard", "guilds", limit],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const response = await fetch(`/api/leaderboard/guilds?limit=${limit}`);
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useTopStreakers = (limit = 10) => {
  return useQuery({
    queryKey: ["leaderboard", "streakers", limit],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const response = await fetch(`/api/leaderboard/streakers?limit=${limit}`);
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useTopEvents = (limit = 10) => {
  return useQuery({
    queryKey: ["leaderboard", "events", limit],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const response = await fetch(`/api/leaderboard/events?limit=${limit}`);
      if (!response.ok) return [];
      return response.json();
    },
  });
};
