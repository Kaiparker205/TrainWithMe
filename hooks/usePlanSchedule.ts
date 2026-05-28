import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface PlanSchedule {
  id: string;
  planId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionName: string;
  focusArea: string | null;
  notes: string | null;
  createdAt: string;
}

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const usePlanSchedule = (planId: string) => {
  return useQuery({
    queryKey: ["plan-schedule", planId],
    queryFn: async (): Promise<PlanSchedule[]> => {
      const response = await fetch(`/api/training/plans/${planId}/schedule`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!planId,
  });
};

export const useAddPlanSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ planId, ...schedule }: any) => {
      const response = await fetch(`/api/training/plans/${planId}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schedule),
      });
      if (!response.ok) throw new Error("Failed to add schedule");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["plan-schedule", variables.planId] });
    },
  });
};

export const useUpdatePlanSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, planId, ...updates }: any) => {
      const response = await fetch(`/api/training/schedule/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update schedule");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["plan-schedule", variables.planId] });
    },
  });
};

export const useDeletePlanSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, planId }: { id: string; planId: string }) => {
      const response = await fetch(`/api/training/schedule/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete schedule");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["plan-schedule", variables.planId] });
    },
  });
};
