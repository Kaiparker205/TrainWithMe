"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dumbbell, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlanExercise {
  id: string; name: string; sets: number; reps: string | null;
  duration: number | null; rest: number | null; dayOfWeek: number | null; order: number;
}
interface AssignedPlan {
  id: string; title: string; description: string | null; exercises: PlanExercise[];
}
interface MyCoachRelation {
  id: string;
  plan: AssignedPlan | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Exercise day group ───────────────────────────────────────────────────────

function ExerciseDay({ day, exercises }: { day: number | null; exercises: PlanExercise[] }) {
  const [open, setOpen] = useState(true);
  const { t } = useTranslation();
  const label = day === null ? t("myCoach.dayGeneral") : t(`common.days.${day}`);

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left"
      >
        <span className="font-semibold text-sm">{label}</span>
        {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
      {open && (
        <div className="divide-y divide-border">
          {exercises.map((ex) => (
            <div key={ex.id} className="px-4 py-3 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Dumbbell className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{ex.name}</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {ex.sets > 0 && <Badge variant="outline" className="text-xs">{ex.sets} sets</Badge>}
                  {ex.reps && <Badge variant="outline" className="text-xs">{ex.reps} reps</Badge>}
                  {ex.duration && <Badge variant="outline" className="text-xs">{ex.duration}s</Badge>}
                  {ex.rest && <Badge variant="secondary" className="text-xs">Rest {ex.rest}s</Badge>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const TrainingPlans = () => {
  const { t } = useTranslation();
  const { data: relation, isLoading } = useQuery<MyCoachRelation | null>({
    queryKey: ["my-coach"],
    queryFn: () => apiFetch<MyCoachRelation | null>("/api/client/my-coach"),
  });

  const plan = relation?.plan ?? null;

  const exercisesByDay = plan?.exercises.reduce<Record<string, PlanExercise[]>>((acc, ex) => {
    const key = String(ex.dayOfWeek ?? "null");
    (acc[key] ??= []).push(ex);
    return acc;
  }, {}) ?? {};

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-heading font-bold">{t("plans.title", "My Training Plan")}</h1>
        <p className="text-muted-foreground mt-1">
          {t("plans.subtitle", "The training program your coach assigned you")}
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : plan ? (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-xl">{plan.title}</CardTitle>
            {plan.description && <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>}
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(exercisesByDay).length > 0 ? (
              Object.entries(exercisesByDay).map(([day, exs]) => (
                <ExerciseDay key={day} day={day === "null" ? null : Number(day)} exercises={exs} />
              ))
            ) : (
              <p className="text-muted-foreground text-sm">{t("myCoach.noPlanExercises")}</p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-card border-border">
          <CardContent className="py-12 text-center">
            <Dumbbell className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">{t("myCoach.noPlan")}</h3>
            <p className="text-muted-foreground">{t("myCoach.noPlanDesc")}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TrainingPlans;
