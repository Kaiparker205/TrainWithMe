import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string | null;
  challenge_type: string;
  target_value: number;
  xp_reward: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
}

export interface GuildChallengeEntry {
  id: string;
  challenge_id: string;
  guild_id: string;
  current_progress: number;
  completed_at: string | null;
  rank_position: number | null;
  xp_earned: number;
  created_at: string;
  updated_at: string;
  guilds?: {
    id: string;
    name: string;
    logoUrl: string | null;
    memberCount: number | null;
  };
}

export const useWeeklyChallenges = () => {
  return useQuery({
    queryKey: ["weekly-challenges"],
    queryFn: async (): Promise<WeeklyChallenge[]> => {
      const response = await fetch("/api/challenges");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useChallengeLeaderboard = (challengeId: string) => {
  return useQuery({
    queryKey: ["challenge-leaderboard", challengeId],
    queryFn: async (): Promise<GuildChallengeEntry[]> => {
      const response = await fetch(`/api/challenges/${challengeId}/leaderboard`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!challengeId,
  });
};

export const useJoinChallenge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ challengeId, guildId }: { challengeId: string; guildId: string }) => {
      const response = await fetch("/api/challenges/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, guildId }),
      });
      if (!response.ok) throw new Error("Failed to join challenge");
      return response.json();
    },
    onSuccess: (_, { challengeId }) => {
      queryClient.invalidateQueries({ queryKey: ["challenge-leaderboard", challengeId] });
      queryClient.invalidateQueries({ queryKey: ["weekly-challenges"] });
    },
  });
};

export const useUpdateChallengeProgress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { challengeId: string; guildId: string; progressIncrement: number }) => {
      const response = await fetch("/api/challenges/progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!response.ok) throw new Error("Failed to update progress");
      return response.json();
    },
    onSuccess: (_, { challengeId }) => {
      queryClient.invalidateQueries({ queryKey: ["challenge-leaderboard", challengeId] });
    },
  });
};
