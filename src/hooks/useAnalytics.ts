import { useQuery } from "@tanstack/react-query";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AnalyticsData {
  userGrowth: { date: string; count: number }[];
  activityTrends: { date: string; workouts: number; posts: number }[];
  engagementMetrics: {
    dailyActiveUsers: number;
    avgSessionsPerUser: number;
    totalWorkouts: number;
    totalPosts: number;
    totalChallengesCompleted: number;
  };
  zoneStats: { zone: string; members: number; posts: number }[];
  topUsers: { name: string; xp: number; level: number }[];
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useAnalytics = (days: number = 30) => {
  return useQuery<AnalyticsData>({
    queryKey: ["admin-analytics", days],
    queryFn: async (): Promise<AnalyticsData> => {
      const res = await fetch(`/api/admin/analytics?days=${days}`, {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
      return res.json() as Promise<AnalyticsData>;
    },
  });
};