import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface WorkoutStreak {
  id: string;
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastWorkoutAt: string | null;
  multiplier: number;
}

export interface StreakMilestone {
  id: string;
  dayThreshold: number;
  rewardDescription: string;
  iconUrl: string | null;
}

export const STREAK_MILESTONES = [
  { days: 7, nameKey: "streak.weekWarrior", xpBonus: 100, icon: "🔥", color: "text-orange-500" },
  { days: 30, nameKey: "streak.monthMaster", xpBonus: 500, icon: "💪", color: "text-purple-500" },
  { days: 100, nameKey: "streak.centuryChampion", xpBonus: 2000, icon: "🏆", color: "text-yellow-500" },
  { days: 365, nameKey: "streak.yearLegend", xpBonus: 10000, icon: "👑", color: "text-amber-400" },
];

export const useWorkoutStreak = () => {
  return useQuery({
    queryKey: ["workout-streak"],
    queryFn: async (): Promise<WorkoutStreak | null> => {
      const response = await fetch("/api/streaks");
      if (!response.ok) return null;
      return response.json();
    },
  });
};

export const useStreakMilestones = () => {
  return useQuery({
    queryKey: ["streak-milestones"],
    queryFn: async (): Promise<StreakMilestone[]> => {
      const response = await fetch("/api/streaks/milestones");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useCheckAndAwardMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (currentStreak: number) => {
      const response = await fetch("/api/streaks/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentStreak }),
      });
      if (!response.ok) throw new Error("Failed to check milestones");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["streak-milestones"] });
      queryClient.invalidateQueries({ queryKey: ["user-xp"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["xp-transactions"] });
    },
  });
};

export const getStreakStatus = (streak: WorkoutStreak | null | undefined) => {
  if (!streak) return { status: "none", messageKey: "dashboard.streakMsgNone" };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastWorkout = streak.lastWorkoutAt 
    ? new Date(streak.lastWorkoutAt) 
    : null;
  lastWorkout?.setHours(0, 0, 0, 0);

  if (!lastWorkout) {
    return { status: "none", messageKey: "dashboard.streakMsgNone" };
  }

  const diffDays = Math.floor((today.getTime() - lastWorkout.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return { status: "active", messageKey: "dashboard.streakMsgActive" };
  } else if (diffDays === 1) {
    return { status: "pending", messageKey: "dashboard.streakMsgPending" };
  } else {
    return { status: "broken", messageKey: "dashboard.streakMsgBroken" };
  }
};

export const calculateBonusXP = (baseXP: number, multiplier: number): number => {
  return Math.round(baseXP * multiplier);
};
