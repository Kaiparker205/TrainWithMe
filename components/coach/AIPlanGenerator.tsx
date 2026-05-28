"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, Check, Dumbbell, Apple } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ─── Types ────────────────────────────────────────────────────────────────────

interface GeneratedExercise {
  exercise_name: string;
  day_number: number;
  sets: number;
  reps: string | number;
  rest_seconds: number;
  notes: string | null;
}

interface GeneratedMeal {
  meal_name: string;
  meal_time: string;
  day_of_week: number;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  ingredients: string | null;
  instructions: string | null;
}

interface GeneratedTrainingPlan {
  title: string;
  description: string;
  exercises?: GeneratedExercise[];
}

interface GeneratedNutritionPlan {
  title: string;
  description: string;
  daily_calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  goal: string;
  meals?: GeneratedMeal[];
}

type GeneratedPlan = GeneratedTrainingPlan | GeneratedNutritionPlan;

// ─── Constants ────────────────────────────────────────────────────────────────

const categories = [
  { value: "fitness",        label: "Fitness" },
  { value: "team_sports",    label: "Team Sports" },
  { value: "combat_sports",  label: "Combat Sports" },
  { value: "outdoor_sports", label: "Outdoor Sports" },
];

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Inline mutations (replaces useCoachDashboard / useNutritionPlans hooks) ──

function useCreateTrainingPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: object) => apiFetch<{ id: string }>("/api/coach/plans", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach-plans"] }),
  });
}

function useAddPlanExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: object & { plan_id: string }) =>
      apiFetch(`/api/coach/plans/${(data as any).plan_id}/exercises`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (_, v: any) => qc.invalidateQueries({ queryKey: ["plan-exercises", v.plan_id] }),
  });
}

function useCreateNutritionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: object) => apiFetch<{ id: string }>("/api/nutrition/plans", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["nutrition-plans"] }),
  });
}

function useAddNutritionMeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: object & { plan_id: string }) =>
      apiFetch(`/api/nutrition/plans/${(data as any).plan_id}/meals`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (_, v: any) => qc.invalidateQueries({ queryKey: ["nutrition-meals", v.plan_id] }),
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export const AIPlanGenerator = () => {
  const { toast } = useToast();
  const createPlan        = useCreateTrainingPlan();
  const addExercise       = useAddPlanExercise();
  const createNutritionPlan = useCreateNutritionPlan();
  const addMeal           = useAddNutritionMeal();

  const [type,          setType]          = useState<"training" | "nutrition">("training");
  const [generating,    setGenerating]    = useState(false);
  const [saving,        setSaving]        = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedPlan | null>(null);

  const [config, setConfig] = useState({
    category:       "fitness",
    difficulty:     "intermediate",
    duration_weeks: 4,
    client_name:    "",
    goals:          "",
  });

  const handleGenerate = async () => {
    setGenerating(true);
    setGeneratedPlan(null);
    try {
      const data = await apiFetch<{ plan: GeneratedPlan }>("/api/ai/coach/generate-plan", {
        method: "POST",
        body: JSON.stringify({ type, ...config }),
      });
      setGeneratedPlan(data.plan);
      toast({ title: "Plan generated!" });
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Generation failed", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!generatedPlan) return;
    setSaving(true);
    try {
      if (type === "training") {
        const tp = generatedPlan as GeneratedTrainingPlan;
        const plan = await createPlan.mutateAsync({
          title:          tp.title || "AI Generated Plan",
          description:    tp.description,
          category:       config.category,
          difficulty:     config.difficulty,
          duration_weeks: config.duration_weeks,
          is_free:        true,
        });
        if (tp.exercises) {
          for (let i = 0; i < tp.exercises.length; i++) {
            const ex = tp.exercises[i];
            await addExercise.mutateAsync({
              plan_id:      plan.id,
              exercise_name: ex.exercise_name,
              day_number:   ex.day_number || 1,
              sets:         ex.sets || 3,
              reps:         String(ex.reps || "10"),
              rest_seconds: ex.rest_seconds || 60,
              notes:        ex.notes ?? null,
              order_index:  i,
            });
          }
        }
      } else {
        const np = generatedPlan as GeneratedNutritionPlan;
        const plan = await createNutritionPlan.mutateAsync({
          title:          np.title || "AI Generated Nutrition Plan",
          description:    np.description,
          daily_calories: np.daily_calories || 2000,
          protein_grams:  np.protein_grams || 150,
          carbs_grams:    np.carbs_grams || 200,
          fat_grams:      np.fat_grams || 70,
          goal:           np.goal || "maintenance",
        });
        if (np.meals) {
          for (let i = 0; i < np.meals.length; i++) {
            const meal = np.meals[i];
            await addMeal.mutateAsync({
              plan_id:       plan.id,
              meal_name:     meal.meal_name,
              meal_time:     meal.meal_time || "Breakfast",
              day_of_week:   meal.day_of_week || 1,
              calories:      meal.calories,
              protein_grams: meal.protein_grams,
              carbs_grams:   meal.carbs_grams,
              fat_grams:     meal.fat_grams,
              ingredients:   meal.ingredients ?? null,
              instructions:  meal.instructions ?? null,
              order_index:   i,
            });
          }
        }
      }
      toast({ title: "Plan saved to your dashboard!" });
      setGeneratedPlan(null);
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const tp = generatedPlan as GeneratedTrainingPlan | null;
  const np = generatedPlan as GeneratedNutritionPlan | null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            AI Plan Generator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Type selector */}
          <div className="flex gap-2">
            <Button
              variant={type === "training" ? "default" : "outline"}
              onClick={() => { setType("training"); setGeneratedPlan(null); }}
            >
              <Dumbbell className="w-4 h-4 mr-2" /> Training Plan
            </Button>
            <Button
              variant={type === "nutrition" ? "default" : "outline"}
              onClick={() => { setType("nutrition"); setGeneratedPlan(null); }}
            >
              <Apple className="w-4 h-4 mr-2" /> Nutrition Plan
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {type === "training" && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <Select value={config.category} onValueChange={(v) => setConfig((c) => ({ ...c, category: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Difficulty</label>
                  <Select value={config.difficulty} onValueChange={(v) => setConfig((c) => ({ ...c, difficulty: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["beginner", "intermediate", "advanced"].map((d) => (
                        <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Duration (weeks)</label>
                  <Input type="number" min={1} max={16} value={config.duration_weeks} onChange={(e) => setConfig((c) => ({ ...c, duration_weeks: parseInt(e.target.value) || 4 }))} />
                </div>
              </>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">Client Name (optional)</label>
              <Input value={config.client_name} onChange={(e) => setConfig((c) => ({ ...c, client_name: e.target.value }))} placeholder="e.g., John" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Goals & Notes</label>
            <Textarea
              value={config.goals}
              onChange={(e) => setConfig((c) => ({ ...c, goals: e.target.value }))}
              placeholder={
                type === "training"
                  ? "e.g., Build upper body strength, improve cardio endurance..."
                  : "e.g., Lose weight, high protein diet, vegetarian..."
              }
            />
          </div>

          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
            {generating ? "Generating with AI..." : "Generate Plan"}
          </Button>
        </CardContent>
      </Card>

      {/* Preview */}
      {generatedPlan && (
        <Card className="border-yellow-500/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{generatedPlan.title}</CardTitle>
              <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/50">AI Generated</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {generatedPlan.description && (
              <p className="text-sm text-muted-foreground">{generatedPlan.description}</p>
            )}

            {type === "training" && tp?.exercises && (
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Exercises ({tp.exercises.length})</h4>
                <div className="max-h-[300px] overflow-y-auto space-y-1">
                  {tp.exercises.map((ex, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded bg-muted/50 text-sm">
                      <span className="font-medium">{ex.exercise_name}</span>
                      <span className="text-muted-foreground">
                        Day {ex.day_number} • {ex.sets}×{ex.reps} • {ex.rest_seconds}s rest
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {type === "nutrition" && np && (
              <>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { val: np.daily_calories, label: "Calories" },
                    { val: `${np.protein_grams}g`, label: "Protein" },
                    { val: `${np.carbs_grams}g`,   label: "Carbs" },
                    { val: `${np.fat_grams}g`,     label: "Fat" },
                  ].map(({ val, label }) => (
                    <div key={label} className="text-center p-2 rounded bg-muted/50">
                      <div className="text-lg font-bold">{val}</div>
                      <div className="text-xs text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>
                {np.meals && (
                  <div className="space-y-1 max-h-[300px] overflow-y-auto">
                    {np.meals.map((meal, i) => (
                      <div key={i} className="flex justify-between p-2 rounded bg-muted/50 text-sm">
                        <span className="font-medium">{meal.meal_name}</span>
                        <span className="text-muted-foreground">
                          Day {meal.day_of_week} • {meal.meal_time} • {meal.calories}cal
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            <Button onClick={handleSave} disabled={saving} className="w-full">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
              {saving ? "Saving..." : "Save to Dashboard"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};