"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Dumbbell, Salad, Plus, Trash2, ChevronDown, ChevronRight, X, Flame,
} from "lucide-react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { AIBioRhythmAdjuster } from "@/components/training/AIBioRhythmAdjuster";
import { AIWorkoutRefiner } from "@/components/training/AIWorkoutRefiner";
import { AIWorkoutSuccessModal } from "@/components/training/AIWorkoutSuccessModal";
import { AIMacroEstimator } from "@/components/training/AIMacroEstimator";
import { AIPlanRecalibration } from "@/components/training/AIPlanRecalibration";
import { AIVoiceLogger } from "@/components/training/AIVoiceLogger";

// ─── Types ────────────────────────────────────────────────────────────────────

interface WorkoutExercise {
  id: string; name: string; sets: number; reps: string | null;
  duration: number | null; rest: number | null; order: number;
}
interface WorkoutLog {
  id: string; title: string; notes: string | null; loggedAt: string;
  exercises: WorkoutExercise[];
}
interface FoodEntry {
  id: string; name: string; mealTime: string | null;
  calories: number | null; protein: number | null;
  carbs: number | null; fats: number | null;
  notes: string | null; loggedAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const e = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(e.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

function groupByDate<T extends { loggedAt: string }>(items: T[]) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = format(new Date(item.loggedAt), "yyyy-MM-dd");
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return Array.from(map.entries()).map(([date, entries]) => ({ date, entries }));
}

// ─── Workout day card ─────────────────────────────────────────────────────────

function WorkoutDayCard({
  date, logs, onDelete,
}: {
  date: string; logs: WorkoutLog[]; onDelete: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const label = format(new Date(date), "EEEE, MMM d, yyyy");

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left"
      >
        <span className="font-semibold text-sm">{label}</span>
        {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
      {open && (
        <div className="divide-y divide-border">
          {logs.map((log) => (
            <div key={log.id} className="px-4 py-3 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{log.title}</p>
                  {log.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{log.notes}</p>}
                </div>
                <button
                  onClick={() => onDelete(log.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {log.exercises.length > 0 && (
                <div className="space-y-2">
                  {log.exercises.map((ex) => (
                    <div key={ex.id} className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Dumbbell className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{ex.name}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {ex.sets > 0 && <Badge variant="outline" className="text-xs">{ex.sets} {t("training.setsLabel")}</Badge>}
                          {ex.reps && <Badge variant="outline" className="text-xs">{ex.reps} {t("training.repsLabel")}</Badge>}
                          {ex.duration && <Badge variant="outline" className="text-xs">{ex.duration}s</Badge>}
                          {ex.rest && <Badge variant="secondary" className="text-xs">{t("training.restLabel")} {ex.rest}s</Badge>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Food day card ─────────────────────────────────────────────────────────────

function FoodDayCard({
  date, entries, onDelete,
}: {
  date: string; entries: FoodEntry[]; onDelete: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const label = format(new Date(date), "EEEE, MMM d, yyyy");
  const totalCal = entries.reduce((s, e) => s + (e.calories ?? 0), 0);

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left"
      >
        <span className="font-semibold text-sm">{label}</span>
        <div className="flex items-center gap-2">
          {totalCal > 0 && (
            <Badge variant="secondary" className="text-xs">{totalCal} kcal</Badge>
          )}
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>
      {open && (
        <div className="divide-y divide-border">
          {entries.map((entry) => (
            <div key={entry.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Salad className="w-4 h-4 text-green-500 shrink-0" />
                  <p className="font-medium text-sm">{entry.name}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {entry.mealTime && (
                    <Badge variant="outline" className="text-xs">{entry.mealTime}</Badge>
                  )}
                  <button
                    onClick={() => onDelete(entry.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {entry.calories != null && (
                  <Badge variant="secondary" className="text-xs">{entry.calories} kcal</Badge>
                )}
                {entry.protein != null && (
                  <Badge variant="outline" className="text-xs text-blue-400">{entry.protein}g {t("training.proteinLabel")}</Badge>
                )}
                {entry.carbs != null && (
                  <Badge variant="outline" className="text-xs text-yellow-400">{entry.carbs}g {t("training.carbsLabel")}</Badge>
                )}
                {entry.fats != null && (
                  <Badge variant="outline" className="text-xs text-orange-400">{entry.fats}g {t("training.fatsLabel")}</Badge>
                )}
              </div>
              {entry.notes && (
                <p className="text-xs text-muted-foreground mt-1.5 italic">{entry.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Exercise row builder ─────────────────────────────────────────────────────

interface ExerciseRow { name: string; sets: string; reps: string; duration: string; rest: string; }

function emptyEx(): ExerciseRow { return { name: "", sets: "3", reps: "10", duration: "", rest: "" }; }

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TrainingPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { toast } = useToast();

  // ── Workout form state ──
  const [wTitle, setWTitle] = useState("");
  const [wNotes, setWNotes] = useState("");
  const [wDate, setWDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [exercises, setExercises] = useState<ExerciseRow[]>([emptyEx()]);

  // ── Food form state ──
  const [fName, setFName] = useState("");
  const [fMealTime, setFMealTime] = useState("Lunch");
  const [fCal, setFCal] = useState("");
  const [fProtein, setFProtein] = useState("");
  const [fCarbs, setFCarbs] = useState("");
  const [fFats, setFFats] = useState("");
  const [fNotes, setFNotes] = useState("");
  const [fDate, setFDate] = useState(format(new Date(), "yyyy-MM-dd"));

  // ── Success Modal state ──
  const [showCelebration, setShowCelebration] = useState(false);
  const [lastLoggedWorkout, setLastLoggedWorkout] = useState<any>(null);

  // ── Queries ──
  const { data: workouts = [], isLoading: wLoading } = useQuery<WorkoutLog[]>({
    queryKey: ["workouts"],
    queryFn: () => apiFetch("/api/workouts"),
  });

  const { data: foodEntries = [], isLoading: fLoading } = useQuery<FoodEntry[]>({
    queryKey: ["food-log"],
    queryFn: () => apiFetch("/api/food-log"),
  });

  // ── Workout mutation ──
  const logWorkout = useMutation({
    mutationFn: () =>
      apiFetch("/api/workouts", {
        method: "POST",
        body: JSON.stringify({
          title: wTitle,
          notes: wNotes || null,
          loggedAt: new Date(wDate).toISOString(),
          exercises: exercises
            .filter((e) => e.name.trim())
            .map((e) => ({
              name: e.name.trim(),
              sets: parseInt(e.sets) || 1,
              reps: e.reps || null,
              duration: e.duration ? parseInt(e.duration) : null,
              rest: e.rest ? parseInt(e.rest) : null,
            })),
        }),
      }),
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ["workouts"] });
      toast({ title: t("training.workoutLogged") });
      setLastLoggedWorkout({ title: wTitle, exercises: exercises.filter(e => e.name) });
      setShowCelebration(true);
      setWTitle(""); setWNotes(""); setExercises([emptyEx()]);
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteWorkout = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/workouts/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workouts"] }),
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // ── Food mutation ──
  const logFood = useMutation({
    mutationFn: () =>
      apiFetch("/api/food-log", {
        method: "POST",
        body: JSON.stringify({
          name: fName,
          mealTime: fMealTime || null,
          calories: fCal || null,
          protein: fProtein || null,
          carbs: fCarbs || null,
          fats: fFats || null,
          notes: fNotes || null,
          loggedAt: new Date(fDate).toISOString(),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["food-log"] });
      toast({ title: t("training.mealLogged") });
      setFName(""); setFCal(""); setFProtein(""); setFCarbs(""); setFFats(""); setFNotes("");
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteFood = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/food-log/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["food-log"] }),
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // ── Group by date ──
  const workoutGroups = groupByDate(workouts);
  const foodGroups = groupByDate(foodEntries);

  // ── Exercise helpers ──
  const updateEx = (i: number, field: keyof ExerciseRow, val: string) =>
    setExercises((prev) => prev.map((ex, idx) => idx === i ? { ...ex, [field]: val } : ex));
  const removeEx = (i: number) => setExercises((prev) => prev.filter((_, idx) => idx !== i));

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
          <Dumbbell className="w-7 h-7 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-heading font-bold">{t("training.title")}</h1>
          <p className="text-muted-foreground mt-0.5">{t("training.subtitle")}</p>
        </div>
      </div>

      <AIBioRhythmAdjuster />

      <Tabs defaultValue="training">
        <TabsList className="w-full">
          <TabsTrigger value="training" className="flex-1 flex items-center gap-1.5">
            <Dumbbell className="w-4 h-4" /> {t("training.tabTraining")}
          </TabsTrigger>
          <TabsTrigger value="food" className="flex-1 flex items-center gap-1.5">
            <Salad className="w-4 h-4" /> {t("training.tabFood")}
          </TabsTrigger>
        </TabsList>

        {/* ── Training tab ── */}
        <TabsContent value="training" className="mt-4 space-y-4">
          <AIPlanRecalibration userData={{ }} />
          
          {/* Log form */}
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500" /> {t("training.logWorkout")}
                </CardTitle>
                <AIWorkoutRefiner exercises={exercises} onRefine={() => {}} />
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <AIVoiceLogger 
                onParsed={(parsed) => {
                  setExercises(parsed.map((e: any) => ({
                    name: e.name,
                    sets: e.sets.toString(),
                    reps: e.reps?.toString() || "",
                    rest: e.rest?.toString() || "",
                    duration: ""
                  })));
                }}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.workoutName")}</label>
                  <Input
                    value={wTitle}
                    onChange={(e) => setWTitle(e.target.value)}
                    placeholder={t("training.workoutNamePlaceholder")}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.date")}</label>
                  <Input
                    type="date"
                    value={wDate}
                    onChange={(e) => setWDate(e.target.value)}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
              </div>

              {/* Exercises */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.exercises")}</label>
                <div className="mt-2 space-y-2">
                  {exercises.map((ex, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-secondary/30 border border-border">
                      <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="col-span-2 sm:col-span-4">
                          <Input
                            value={ex.name}
                            onChange={(e) => updateEx(i, "name", e.target.value)}
                            placeholder={t("training.exerciseName")}
                            className="bg-secondary border-border text-sm h-8"
                          />
                        </div>
                        <Input
                          value={ex.sets}
                          onChange={(e) => updateEx(i, "sets", e.target.value)}
                          placeholder={t("training.sets")}
                          type="number"
                          min="1"
                          className="bg-secondary border-border text-sm h-8"
                        />
                        <Input
                          value={ex.reps}
                          onChange={(e) => updateEx(i, "reps", e.target.value)}
                          placeholder={t("training.reps")}
                          className="bg-secondary border-border text-sm h-8"
                        />
                        <Input
                          value={ex.duration}
                          onChange={(e) => updateEx(i, "duration", e.target.value)}
                          placeholder={t("training.duration")}
                          type="number"
                          min="0"
                          className="bg-secondary border-border text-sm h-8"
                        />
                        <Input
                          value={ex.rest}
                          onChange={(e) => updateEx(i, "rest", e.target.value)}
                          placeholder={t("training.rest")}
                          type="number"
                          min="0"
                          className="bg-secondary border-border text-sm h-8"
                        />
                      </div>
                      {exercises.length > 1 && (
                        <button onClick={() => removeEx(i)} className="mt-1 text-muted-foreground hover:text-destructive transition-colors p-1">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 gap-1.5"
                  onClick={() => setExercises((prev) => [...prev, emptyEx()])}
                >
                  <Plus className="w-3.5 h-3.5" /> {t("training.addExercise")}
                </Button>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.notesOptional")}</label>
                <Textarea
                  value={wNotes}
                  onChange={(e) => setWNotes(e.target.value)}
                  placeholder={t("training.howDidItGo")}
                  rows={2}
                  className="mt-1 bg-secondary border-border"
                />
              </div>

              <Button
                className="w-full"
                disabled={!wTitle.trim() || logWorkout.isPending}
                onClick={() => logWorkout.mutate()}
              >
                {logWorkout.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("training.logWorkout")}
              </Button>
            </CardContent>
          </Card>

          {/* History */}
          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Dumbbell className="w-4 h-4" /> {t("training.workoutHistory")}
            </h3>
            {wLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-secondary/30 animate-pulse" />)}
              </div>
            ) : workoutGroups.length > 0 ? (
              <div className="space-y-2">
                {workoutGroups.map(({ date, entries }) => (
                  <WorkoutDayCard
                    key={date}
                    date={date}
                    logs={entries}
                    onDelete={(id) => deleteWorkout.mutate(id)}
                  />
                ))}
              </div>
            ) : (
              <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
                <Dumbbell className="w-12 h-12 mx-auto text-muted-foreground/20" />
                <p className="text-muted-foreground">{t("training.noWorkouts")}</p>
                <p className="text-xs text-muted-foreground">{t("training.noWorkoutsHint")}</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Food tab ── */}
        <TabsContent value="food" className="mt-4 space-y-4">
          {/* Log form */}
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Salad className="w-5 h-5 text-green-500" /> {t("training.logMeal")}
                </CardTitle>
                <AIMacroEstimator 
                  mealName={fName} 
                  onEstimate={(m) => {
                    setFCal(m.calories.toString());
                    setFProtein(m.protein.toString());
                    setFCarbs(m.carbs.toString());
                    setFFats(m.fats.toString());
                  }} 
                />
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.mealFood")}</label>
                  <Input
                    value={fName}
                    onChange={(e) => setFName(e.target.value)}
                    placeholder={t("training.mealFoodPlaceholder")}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.date")}</label>
                  <Input
                    type="date"
                    value={fDate}
                    onChange={(e) => setFDate(e.target.value)}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
              </div>

              {/* Meal time selector */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.mealTime")}</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {[
                    { value: "Breakfast", key: "training.breakfast" },
                    { value: "Lunch",     key: "training.lunch"      },
                    { value: "Dinner",    key: "training.dinner"     },
                    { value: "Snack",     key: "training.snack"      },
                  ].map(({ value, key: tKey }) => (
                    <button
                      key={value}
                      onClick={() => setFMealTime(value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        fMealTime === value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:bg-secondary/50 text-muted-foreground"
                      }`}
                    >
                      {t(tKey)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Macros */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.calories")}</label>
                  <Input
                    type="number" min="0" value={fCal}
                    onChange={(e) => setFCal(e.target.value)}
                    placeholder="kcal"
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.protein")}</label>
                  <Input
                    type="number" min="0" step="0.1" value={fProtein}
                    onChange={(e) => setFProtein(e.target.value)}
                    placeholder="g"
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.carbs")}</label>
                  <Input
                    type="number" min="0" step="0.1" value={fCarbs}
                    onChange={(e) => setFCarbs(e.target.value)}
                    placeholder="g"
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.fats")}</label>
                  <Input
                    type="number" min="0" step="0.1" value={fFats}
                    onChange={(e) => setFFats(e.target.value)}
                    placeholder="g"
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.notesOptional")}</label>
                <Textarea
                  value={fNotes}
                  onChange={(e) => setFNotes(e.target.value)}
                  placeholder={t("training.ingredientsPlaceholder")}
                  rows={2}
                  className="mt-1 bg-secondary border-border"
                />
              </div>

              <Button
                className="w-full"
                disabled={!fName.trim() || logFood.isPending}
                onClick={() => logFood.mutate()}
              >
                {logFood.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("training.logMeal")}
              </Button>
            </CardContent>
          </Card>

          {/* History */}
          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Salad className="w-4 h-4" /> {t("training.foodHistory")}
            </h3>
            {fLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-secondary/30 animate-pulse" />)}
              </div>
            ) : foodGroups.length > 0 ? (
              <div className="space-y-2">
                {foodGroups.map(({ date, entries }) => (
                  <FoodDayCard
                    key={date}
                    date={date}
                    entries={entries}
                    onDelete={(id) => deleteFood.mutate(id)}
                  />
                ))}
              </div>
            ) : (
              <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
                <Salad className="w-12 h-12 mx-auto text-muted-foreground/20" />
                <p className="text-muted-foreground">{t("training.noMeals")}</p>
                <p className="text-xs text-muted-foreground">{t("training.noMealsHint")}</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <AIWorkoutSuccessModal 
        isOpen={showCelebration} 
        onClose={() => setShowCelebration(false)} 
        workoutData={lastLoggedWorkout}
      />
    </div>
  );
}
