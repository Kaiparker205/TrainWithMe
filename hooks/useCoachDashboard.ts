import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const useCoachPlans = () => {
  return useQuery({
    queryKey: ["coach-plans"],
    queryFn: async () => {
      const response = await fetch("/api/coach/plans");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const usePlanExercises = (planId: string) => {
  return useQuery({
    queryKey: ["plan-exercises", planId],
    queryFn: async () => {
      const response = await fetch(`/api/coach/plans/${planId}/exercises`);
      if (!response.ok) throw new Error("Failed to fetch exercises");
      return response.json();
    },
    enabled: !!planId,
  });
};

export const useAddPlanExercise = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ planId, ...exercise }: any) => {
      const response = await fetch(`/api/coach/plans/${planId}/exercises`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exercise),
      });
      if (!response.ok) throw new Error("Failed to add exercise");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["plan-exercises", variables.planId] });
    },
  });
};

export const useCoachClients = () => {
  return useQuery({
    queryKey: ["coach-clients"],
    queryFn: async () => {
      const response = await fetch("/api/coach/clients");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useAddCoachClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { clientId: string; planId?: string }) => {
      const response = await fetch("/api/coach/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!response.ok) throw new Error("Failed to add client");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-clients"] });
    },
  });
};

export const useCreateTrainingPlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (plan: any) => {
      const response = await fetch("/api/coach/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      });
      if (!response.ok) throw new Error("Failed to create plan");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-plans"] });
    },
  });
};
