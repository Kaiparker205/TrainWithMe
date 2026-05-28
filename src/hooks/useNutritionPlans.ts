import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface NutritionPlan {
  id: string;
  coachId: string;
  title: string;
  description: string | null;
  dailyCalories: number | null;
  proteinGrams: number | null;
  carbsGrams: number | null;
  fatGrams: number | null;
  goal: string | null;
  createdAt: string;
}

export interface NutritionMeal {
  id: string;
  planId: string;
  mealName: string;
  mealTime: string;
  dayOfWeek: number;
  calories: number | null;
  proteinGrams: number | null;
  carbsGrams: number | null;
  fatGrams: number | null;
  ingredients: string | null;
  instructions: string | null;
  order: number;
  createdAt: string;
}

export const useNutritionPlans = () => {
  return useQuery({
    queryKey: ["nutrition-plans"],
    queryFn: async (): Promise<NutritionPlan[]> => {
      const response = await fetch("/api/nutrition/plans");
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const useNutritionMeals = (planId: string) => {
  return useQuery({
    queryKey: ["nutrition-meals", planId],
    queryFn: async (): Promise<NutritionMeal[]> => {
      const response = await fetch(`/api/nutrition/plans/${planId}/meals`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!planId,
  });
};

export const useCreateNutritionPlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (plan: any) => {
      const response = await fetch("/api/nutrition/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      });
      if (!response.ok) throw new Error("Failed to create nutrition plan");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition-plans"] });
    },
  });
};

export const useAddNutritionMeal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ planId, ...meal }: any) => {
      const response = await fetch(`/api/nutrition/plans/${planId}/meals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(meal),
      });
      if (!response.ok) throw new Error("Failed to add meal");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["nutrition-meals", variables.planId] });
    },
  });
};

export const useDeleteNutritionMeal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, planId }: { id: string; planId: string }) => {
      const response = await fetch(`/api/nutrition/meals/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete meal");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["nutrition-meals", variables.planId] });
    },
  });
};
