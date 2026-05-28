"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  Brain, Upload, Video, CheckCircle, AlertCircle, Loader2, Sparkles,
  MessageSquare, Crown, Dumbbell, Salad, TrendingUp, Flame, Plus, Trash2,
  ChevronDown, ChevronRight, X, Camera, Wand2, Activity, RefreshCw,
  CheckCircle2, Shield, Utensils,
} from "lucide-react";
import dynamic from "next/dynamic";

const PoseEstimator = dynamic(() => import("@/components/pose/PoseEstimator"), { ssr: false });
import { formatDistanceToNow, format } from "date-fns";
import AIChatInterface from "@/components/ai-chat/AIChatInterface";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ProGate } from "@/components/subscription/ProGate";
import { useSubscription } from "@/hooks/useSubscription";
import { OllamaTerminal } from "@/components/ai-coach/OllamaTerminal";
import { Terminal } from "lucide-react";
import { AINutritionAudit } from "@/components/training/AINutritionAudit";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Zone { id: string; name: string }

interface TrainingVideo {
  id: string; title: string; video_url: string;
  status: "pending" | "analyzing" | "completed" | "failed"; created_at: string;
}
interface AIAnalysis {
  id: string; video_id: string; overall_score: number;
  form_score: number; technique_score: number;
  feedback: string | null; improvements: unknown[] | null;
}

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

interface ProgressEntry {
  id: string; category: string; value: number; unit: string;
  notes: string | null; recordedAt: string;
}

interface AIPlanExercise {
  id: string; name: string; sets: number; reps: string | null;
  duration: number | null; rest: number | null; dayOfWeek: number | null; order: number;
}
interface AIPlanSchedule {
  id: string; dayOfWeek: number; sessionName: string | null;
  focusArea: string | null; startTime: string | null; endTime: string | null; notes: string | null;
}
interface AIPlan {
  id: string; title: string; description: string | null;
  createdAt: string;
  exercises: AIPlanExercise[];
  schedules: AIPlanSchedule[];
}
interface AINutritionMeal {
  id: string; name: string; calories: number | null; protein: number | null;
  carbs: number | null; fats: number | null; mealTime: string | null;
  dayOfWeek: number | null; ingredients: string | null; order: number;
}
interface AINutritionPlan {
  id: string; title: string; description: string | null;
  createdAt: string; meals: AINutritionMeal[];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ─── Constants ────────────────────────────────────────────────────────────────

const PROGRESS_CATEGORIES = [
  { value: "weight",   label: "Weight",         unit: "kg",    color: "#6366f1" },
  { value: "bodyfat",  label: "Body Fat",        unit: "%",     color: "#f59e0b" },
  { value: "muscle",   label: "Muscle Mass",     unit: "kg",    color: "#10b981" },
  { value: "calories", label: "Calories",        unit: "kcal",  color: "#ef4444" },
  { value: "steps",    label: "Steps",           unit: "steps", color: "#3b82f6" },
  { value: "pr",       label: "Personal Record", unit: "kg",    color: "#8b5cf6" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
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

interface ExerciseRow { name: string; sets: string; reps: string; duration: string; rest: string; }
function emptyEx(): ExerciseRow { return { name: "", sets: "3", reps: "10", duration: "", rest: "" }; }

// ─── Sub-components ──────────────────────────────────────────────────────────

function WorkoutDayCard({ date, logs, onDelete }: { date: string; logs: WorkoutLog[]; onDelete: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left">
        <span className="font-semibold text-sm">{format(new Date(date), "EEEE, MMM d, yyyy")}</span>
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
                <button onClick={() => onDelete(log.id)} className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded shrink-0">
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
          ))}
        </div>
      )}
    </div>
  );
}

function FoodDayCard({ date, entries, onDelete }: { date: string; entries: FoodEntry[]; onDelete: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  const totalCal = entries.reduce((s, e) => s + (e.calories ?? 0), 0);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left">
        <span className="font-semibold text-sm">{format(new Date(date), "EEEE, MMM d, yyyy")}</span>
        <div className="flex items-center gap-2">
          {totalCal > 0 && <Badge variant="secondary" className="text-xs">{totalCal} kcal</Badge>}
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
                  {entry.mealTime && <Badge variant="outline" className="text-xs">{entry.mealTime}</Badge>}
                  <button onClick={() => onDelete(entry.id)} className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {entry.calories != null && <Badge variant="secondary" className="text-xs">{entry.calories} kcal</Badge>}
                {entry.protein != null && <Badge variant="outline" className="text-xs text-blue-400">{entry.protein}g protein</Badge>}
                {entry.carbs != null && <Badge variant="outline" className="text-xs text-yellow-400">{entry.carbs}g carbs</Badge>}
                {entry.fats != null && <Badge variant="outline" className="text-xs text-orange-400">{entry.fats}g fats</Badge>}
              </div>
              {entry.notes && <p className="text-xs text-muted-foreground mt-1.5 italic">{entry.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AIPlanCard({ plan, onDelete }: { plan: AIPlan; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const byDay = plan.exercises.reduce<Record<number, AIPlanExercise[]>>((acc, ex) => {
    const day = ex.dayOfWeek ?? 0;
    if (!acc[day]) acc[day] = [];
    acc[day].push(ex);
    return acc;
  }, {});

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left">
        <div className="flex items-center gap-2 min-w-0">
          <Dumbbell className="w-4 h-4 text-primary shrink-0" />
          <span className="font-semibold text-sm truncate">{plan.title}</span>
          <Badge variant="secondary" className="text-xs shrink-0">{plan.exercises.length} exercises</Badge>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-muted-foreground hover:text-destructive transition-colors p-1">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>
      {open && (
        <div className="px-4 py-3 space-y-3 divide-y divide-border">
          {plan.description && (
            <p className="text-xs text-muted-foreground pb-2">
              {plan.description.replace("[AI Generated] ", "")}
            </p>
          )}
          {Object.entries(byDay).map(([day, exs]) => (
            <div key={day} className="pt-3 space-y-2">
              <p className="text-xs font-semibold text-primary uppercase tracking-wider">{DAYS[Number(day)]}</p>
              {exs.map((ex) => (
                <div key={ex.id} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Dumbbell className="w-3 h-3 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{ex.name}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ex.sets > 0 && <Badge variant="outline" className="text-xs">{ex.sets} sets</Badge>}
                      {ex.reps && <Badge variant="outline" className="text-xs">{ex.reps} reps</Badge>}
                      {ex.duration && <Badge variant="outline" className="text-xs">{ex.duration}s</Badge>}
                      {ex.rest && <Badge variant="secondary" className="text-xs">Rest {ex.rest}s</Badge>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AINutritionPlanCard({ plan, onDelete }: { plan: AINutritionPlan; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const byMealTime = plan.meals.reduce<Record<string, AINutritionMeal[]>>((acc, m) => {
    const key = m.mealTime ?? "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push(m);
    return acc;
  }, {});
  const totalCal = plan.meals.reduce((s, m) => s + (m.calories ?? 0), 0);

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left">
        <div className="flex items-center gap-2 min-w-0">
          <Utensils className="w-4 h-4 text-green-500 shrink-0" />
          <span className="font-semibold text-sm truncate">{plan.title}</span>
          {totalCal > 0 && <Badge variant="secondary" className="text-xs shrink-0">{totalCal} kcal/day</Badge>}
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-muted-foreground hover:text-destructive transition-colors p-1">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>
      {open && (
        <div className="px-4 py-3 space-y-3 divide-y divide-border">
          {plan.description && (
            <p className="text-xs text-muted-foreground pb-2">
              {plan.description.replace("[AI Generated] ", "")}
            </p>
          )}
          {Object.entries(byMealTime).map(([mealTime, meals]) => (
            <div key={mealTime} className="pt-3 space-y-2">
              <p className="text-xs font-semibold text-green-500 uppercase tracking-wider">{mealTime}</p>
              {meals.map((meal) => (
                <div key={meal.id} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Salad className="w-3 h-3 text-green-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{meal.name}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {meal.calories != null && <Badge variant="secondary" className="text-xs">{meal.calories} kcal</Badge>}
                      {meal.protein != null && <Badge variant="outline" className="text-xs text-blue-400">{meal.protein}g protein</Badge>}
                      {meal.carbs != null && <Badge variant="outline" className="text-xs text-yellow-400">{meal.carbs}g carbs</Badge>}
                      {meal.fats != null && <Badge variant="outline" className="text-xs text-orange-400">{meal.fats}g fat</Badge>}
                    </div>
                    {meal.ingredients && <p className="text-xs text-muted-foreground mt-1 italic">{meal.ingredients}</p>}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProgressChart({ entries, category, noDataMsg, needMoreMsg }: { entries: ProgressEntry[]; category: string; noDataMsg: string; needMoreMsg: string }) {
  const cat = PROGRESS_CATEGORIES.find((c) => c.value === category);
  const data = entries
    .filter((e) => e.category === category)
    .slice().sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
    .slice(-30)
    .map((e) => ({
      date: new Date(e.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      value: e.value,
    }));

  if (data.length < 2) {
    return (
      <div className="h-40 flex items-center justify-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
        {data.length === 0 ? noDataMsg : needMoreMsg}
      </div>
    );
  }
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`ai-grad-${category}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={cat?.color ?? "#6366f1"} stopOpacity={0.3} />
              <stop offset="95%" stopColor={cat?.color ?? "#6366f1"} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => [`${v} ${cat?.unit ?? ""}`, cat?.label ?? category]}
          />
          <Area type="monotone" dataKey="value" stroke={cat?.color ?? "#6366f1"} fill={`url(#ai-grad-${category})`} strokeWidth={2} dot={{ r: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const AICoach = () => {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const { isPro } = useSubscription();

  // ── Video state ──
  const [title, setTitle] = useState("");
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState<string>("");
  const [exerciseName, setExerciseName] = useState("");
  const [selectedFileName, setSelectedFileName] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // ── Progress state ──
  const [progCategory, setProgCategory] = useState("weight");
  const [progValue, setProgValue] = useState("");
  const [progNotes, setProgNotes] = useState("");

  // ── Generate Plan state ──
  const [genGoal, setGenGoal] = useState("");
  const [genLevel, setGenLevel] = useState("beginner");
  const [genInjuries, setGenInjuries] = useState("");
  const [genDays, setGenDays] = useState("3");
  const [genEquipment, setGenEquipment] = useState("gym");
  const [genNutrition, setGenNutrition] = useState(false);
  const [genResult, setGenResult] = useState<{ trainingPlanId: string; nutritionPlanId?: string } | null>(null);

  // ── Recovery state ──
  const [recoveryData, setRecoveryData] = useState<{
    status: string; score: number; label: string; color: string; emoji: string;
    explanation: string; suggestions: string[];
    stats: { daysWorked: number; totalSets: number; totalExercises: number; streak: number };
  } | null>(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  // ── Queries ──
  const { data: videos, isLoading: videosLoading } = useQuery<TrainingVideo[]>({
    queryKey: ["ai-videos"],
    queryFn: () => apiFetch("/api/ai/coach/videos"),
  });
  const { data: analyses } = useQuery<AIAnalysis[]>({
    queryKey: ["ai-analyses"],
    queryFn: () => apiFetch("/api/ai/coach/analyze"),
  });
  const { data: zones } = useQuery<Zone[]>({
    queryKey: ["sport-zones"],
    queryFn: () => apiFetch("/api/zones"),
  });
  const { data: workouts = [], isLoading: wLoading } = useQuery<WorkoutLog[]>({
    queryKey: ["workouts"],
    queryFn: () => apiFetch("/api/workouts"),
  });
  const { data: foodEntries = [], isLoading: fLoading } = useQuery<FoodEntry[]>({
    queryKey: ["food-log"],
    queryFn: () => apiFetch("/api/food-log"),
  });
  const { data: progress = [] } = useQuery<ProgressEntry[]>({
    queryKey: ["progress"],
    queryFn: () => apiFetch("/api/progress"),
  });
  const { data: aiPlans } = useQuery<{
    trainingPlans: AIPlan[];
    nutritionPlans: AINutritionPlan[];
  }>({
    queryKey: ["ai-plans"],
    queryFn: () => apiFetch("/api/ai/my-plans"),
  });

  // ── Video mutations ──
  const uploadVideo = useMutation({
    mutationFn: async ({ file, title: t, zoneId }: { file: File; title: string; zoneId?: string }) => {
      const body = new FormData();
      body.append("file", file); body.append("title", t);
      if (zoneId) body.append("zoneId", zoneId);
      const res = await fetch("/api/ai/coach/videos", { method: "POST", body });
      if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-videos"] }); toast.success(t("aiCoach.videoUploaded")); },
    onError: (e: Error) => toast.error(e.message),
  });
  const analyzeVideo = useMutation({
    mutationFn: (body: { videoId: string; videoUrl: string; sportType?: string; exerciseName?: string }) =>
      apiFetch("/api/ai/coach/analyze", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-analyses"] }); qc.invalidateQueries({ queryKey: ["ai-videos"] }); toast.success(t("aiCoach.analysisStarted")); },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Workout mutations ──
  const logWorkout = useMutation({
    mutationFn: () => apiFetch("/api/workouts", {
      method: "POST",
      body: JSON.stringify({
        title: wTitle, notes: wNotes || null,
        loggedAt: new Date(wDate).toISOString(),
        exercises: exercises.filter((e) => e.name.trim()).map((e, i) => ({
          name: e.name.trim(), sets: parseInt(e.sets) || 1,
          reps: e.reps || null,
          duration: e.duration ? parseInt(e.duration) : null,
          rest: e.rest ? parseInt(e.rest) : null,
          order: i,
        })),
      }),
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workouts"] }); toast.success(t("aiCoach.workoutLogged")); setWTitle(""); setWNotes(""); setExercises([emptyEx()]); },
    onError: (e: Error) => toast.error(e.message),
  });
  const deleteWorkout = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/workouts/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workouts"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Food mutations ──
  const logFood = useMutation({
    mutationFn: () => apiFetch("/api/food-log", {
      method: "POST",
      body: JSON.stringify({
        name: fName, mealTime: fMealTime || null,
        calories: fCal || null, protein: fProtein || null,
        carbs: fCarbs || null, fats: fFats || null,
        notes: fNotes || null, loggedAt: new Date(fDate).toISOString(),
      }),
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["food-log"] }); toast.success(t("aiCoach.mealLogged")); setFName(""); setFCal(""); setFProtein(""); setFCarbs(""); setFFats(""); setFNotes(""); },
    onError: (e: Error) => toast.error(e.message),
  });
  const deleteFood = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/food-log/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["food-log"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Generate Plan mutation ──
  const generatePlan = useMutation({
    mutationFn: () => apiFetch<{ trainingPlanId: string; nutritionPlanId?: string }>("/api/ai/generate-plan", {
      method: "POST",
      body: JSON.stringify({
        goal: genGoal, fitnessLevel: genLevel,
        injuries: genInjuries || null,
        daysPerWeek: parseInt(genDays),
        equipment: genEquipment,
        includeNutrition: genNutrition,
      }),
    }),
    onSuccess: (data) => { setGenResult(data); qc.invalidateQueries({ queryKey: ["ai-plans"] }); toast.success(t("aiCoach.planGeneratedSaved")); },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Recovery fetch ──
  const fetchRecovery = async () => {
    setRecoveryLoading(true);
    try {
      const data = await apiFetch<typeof recoveryData>(`/api/ai/recovery?lang=${i18n.language}`);
      setRecoveryData(data);
    } catch (e: unknown) {
      toast.error((e as Error).message ?? "Failed to load recovery data");
    } finally {
      setRecoveryLoading(false);
    }
  };

  // ── Progress mutation ──
  const logProgress = useMutation({
    mutationFn: () => {
      const cat = PROGRESS_CATEGORIES.find((c) => c.value === progCategory)!;
      return apiFetch("/api/progress", {
        method: "POST",
        body: JSON.stringify({ category: progCategory, value: parseFloat(progValue), unit: cat.unit, notes: progNotes || null }),
      });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["progress"] }); toast.success(t("aiCoach.progressLogged")); setProgValue(""); setProgNotes(""); },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Helpers ──
  const getAnalysisForVideo = (videoId: string) => analyses?.find((a) => a.video_id === videoId);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFileName(file.name);
      if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };
  const handleUpload = () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file || !title) return;
    uploadVideo.mutate({ file, title, zoneId: selectedZone || undefined });
    setTitle(""); setExerciseName(""); setSelectedFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  const handleAnalyze = (video: TrainingVideo) => {
    const zone = zones?.find((z) => z.id === selectedZone);
    analyzeVideo.mutate({ videoId: video.id, videoUrl: video.video_url, sportType: zone?.name, exerciseName });
  };
  const updateEx = (i: number, field: keyof ExerciseRow, val: string) =>
    setExercises((prev) => prev.map((ex, idx) => idx === i ? { ...ex, [field]: val } : ex));
  const removeEx = (i: number) => setExercises((prev) => prev.filter((_, idx) => idx !== i));

  const workoutGroups = groupByDate(workouts);
  const foodGroups = groupByDate(foodEntries);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg">
          <Brain className="w-7 h-7 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-heading font-bold">{t("aiCoach.title")}</h1>
          <p className="text-muted-foreground">{t("aiCoach.subtitle")}</p>
        </div>
        <div className="ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTerminalOpen(true)}
            className="hidden sm:flex items-center gap-2 bg-zinc-950 border-emerald-900/50 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-950/30 font-mono text-[10px] tracking-tighter uppercase"
          >
            <Terminal className="w-4 h-4" />
            Local AI System
          </Button>
        </div>
      </div>
      <OllamaTerminal open={terminalOpen} onOpenChange={setTerminalOpen} />

      <Tabs defaultValue="chat">
        <TabsList className="flex w-full overflow-x-auto h-auto min-h-12 bg-secondary/50 rounded-xl p-1 gap-0.5 flex-nowrap">
          <TabsTrigger value="chat" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <MessageSquare className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabChat")}</span>
          </TabsTrigger>
          <TabsTrigger value="training" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <Dumbbell className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabTraining")}</span>
          </TabsTrigger>
          <TabsTrigger value="food" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <Salad className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabFood")}</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <TrendingUp className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabProgress")}</span>
          </TabsTrigger>
          <TabsTrigger value="video" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <Video className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabVideo")}</span>
            {!isPro && <Crown className="w-3 h-3 ml-0.5 text-yellow-500" />}
          </TabsTrigger>
          <TabsTrigger value="pose" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <Camera className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabPose")}</span>
            {!isPro && <Crown className="w-3 h-3 ml-0.5 text-yellow-500" />}
          </TabsTrigger>
          <TabsTrigger value="generate" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <Wand2 className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabGenerate")}</span>
            {!isPro && <Crown className="w-3 h-3 ml-0.5 text-yellow-500" />}
          </TabsTrigger>
          <TabsTrigger value="recovery" className="rounded-lg flex items-center gap-1.5 shrink-0">
            <Activity className="w-4 h-4" /><span className="hidden sm:inline">{t("aiCoach.tabRecovery")}</span>
            {!isPro && <Crown className="w-3 h-3 ml-0.5 text-yellow-500" />}
          </TabsTrigger>
        </TabsList>

        {/* ── Chat ─────────────────────────────────────────────────────── */}
        <TabsContent value="chat" className="mt-4">
          {!isPro && (
            <div className="mb-3 flex items-center gap-2 text-xs text-yellow-500 bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-3 py-2">
              <Crown className="w-3 h-3 shrink-0" />
              {t("aiCoach.freePlanBanner")}
            </div>
          )}
          <AIChatInterface onPlanSaved={() => {
            qc.invalidateQueries({ queryKey: ["ai-plans"] });
            toast.success(t("aiCoach.planSaved"));
          }} />
        </TabsContent>

        {/* ── Training ─────────────────────────────────────────────────── */}
        <TabsContent value="training" className="mt-4 space-y-4">
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" /> {t("aiCoach.logWorkoutTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.workoutNameLabel")}</label>
                  <Input value={wTitle} onChange={(e) => setWTitle(e.target.value)} placeholder={t("aiCoach.workoutNamePlaceholder")} className="mt-1 bg-secondary border-border" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.dateLabel")}</label>
                  <Input type="date" value={wDate} onChange={(e) => setWDate(e.target.value)} className="mt-1 bg-secondary border-border" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.exercisesLabel")}</label>
                <div className="mt-2 space-y-2">
                  {exercises.map((ex, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-secondary/30 border border-border">
                      <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="col-span-2 sm:col-span-4">
                          <Input value={ex.name} onChange={(e) => updateEx(i, "name", e.target.value)} placeholder={t("aiCoach.exerciseNamePlaceholder2")} className="bg-secondary border-border text-sm h-8" />
                        </div>
                        <Input value={ex.sets} onChange={(e) => updateEx(i, "sets", e.target.value)} placeholder={t("aiCoach.setsPlaceholder")} type="number" min="1" className="bg-secondary border-border text-sm h-8" />
                        <Input value={ex.reps} onChange={(e) => updateEx(i, "reps", e.target.value)} placeholder={t("aiCoach.repsPlaceholder")} className="bg-secondary border-border text-sm h-8" />
                        <Input value={ex.duration} onChange={(e) => updateEx(i, "duration", e.target.value)} placeholder={t("aiCoach.durationPlaceholder")} type="number" min="0" className="bg-secondary border-border text-sm h-8" />
                        <Input value={ex.rest} onChange={(e) => updateEx(i, "rest", e.target.value)} placeholder={t("aiCoach.restPlaceholder")} type="number" min="0" className="bg-secondary border-border text-sm h-8" />
                      </div>
                      {exercises.length > 1 && (
                        <button onClick={() => removeEx(i)} className="mt-1 text-muted-foreground hover:text-destructive transition-colors p-1">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="mt-2 gap-1.5" onClick={() => setExercises((prev) => [...prev, emptyEx()])}>
                  <Plus className="w-3.5 h-3.5" /> {t("aiCoach.addExercise")}
                </Button>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.notesOptional")}</label>
                <Textarea value={wNotes} onChange={(e) => setWNotes(e.target.value)} placeholder={t("aiCoach.workoutNotesPlaceholder")} rows={2} className="mt-1 bg-secondary border-border" />
              </div>

              <Button className="w-full" disabled={!wTitle.trim() || logWorkout.isPending} onClick={() => logWorkout.mutate()}>
                {logWorkout.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("aiCoach.logWorkoutBtn")}
              </Button>
            </CardContent>
          </Card>

          {/* ── AI Training Plans ─────────────────────────────────────────── */}
          {(aiPlans?.trainingPlans.length ?? 0) > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-primary" /> {t("aiCoach.myTrainingPlans")}
              </h3>
              {aiPlans!.trainingPlans.map((plan) => (
                <AIPlanCard
                  key={plan.id}
                  plan={plan}
                  onDelete={() =>
                    apiFetch("/api/ai/my-plans", {
                      method: "DELETE",
                      body: JSON.stringify({ planId: plan.id, type: "training" }),
                    }).then(() => qc.invalidateQueries({ queryKey: ["ai-plans"] }))
                      .catch((e: Error) => toast.error(e.message))
                  }
                />
              ))}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Dumbbell className="w-4 h-4" /> {t("aiCoach.workoutHistory")}
            </h3>
            {wLoading ? (
              <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-secondary/30 animate-pulse" />)}</div>
            ) : workoutGroups.length > 0 ? (
              <div className="space-y-2">
                {workoutGroups.map(({ date, entries }) => (
                  <WorkoutDayCard key={date} date={date} logs={entries} onDelete={(id) => deleteWorkout.mutate(id)} />
                ))}
              </div>
            ) : (
              <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
                <Dumbbell className="w-12 h-12 mx-auto text-muted-foreground/20" />
                <p className="text-muted-foreground">{t("aiCoach.noWorkouts")}</p>
                <p className="text-xs text-muted-foreground">{t("aiCoach.noWorkoutsHint")}</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Food ─────────────────────────────────────────────────────── */}
        <TabsContent value="food" className="mt-4 space-y-4">
          <AINutritionAudit logs={foodEntries} />
          
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Salad className="w-5 h-5 text-green-500" /> {t("aiCoach.logMealTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.mealFoodLabel")}</label>
                  <Input value={fName} onChange={(e) => setFName(e.target.value)} placeholder={t("aiCoach.mealFoodPlaceholder")} className="mt-1 bg-secondary border-border" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.dateLabel")}</label>
                  <Input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className="mt-1 bg-secondary border-border" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.mealTimeLabel")}</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {[
                    { key: "Breakfast", label: t("aiCoach.breakfast") },
                    { key: "Lunch",     label: t("aiCoach.lunch") },
                    { key: "Dinner",    label: t("aiCoach.dinner") },
                    { key: "Snack",     label: t("aiCoach.snack") },
                  ].map(({ key, label }) => (
                    <button key={key} onClick={() => setFMealTime(key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${fMealTime === key ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50 text-muted-foreground"}`}
                    >{label}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: t("aiCoach.caloriesLabel"), value: fCal, setter: setFCal, placeholder: "kcal", step: "1" },
                  { label: t("aiCoach.proteinLabel"), value: fProtein, setter: setFProtein, placeholder: "g", step: "0.1" },
                  { label: t("aiCoach.carbsLabel"), value: fCarbs, setter: setFCarbs, placeholder: "g", step: "0.1" },
                  { label: t("aiCoach.fatsLabel"), value: fFats, setter: setFFats, placeholder: "g", step: "0.1" },
                ].map(({ label, value, setter, placeholder, step }) => (
                  <div key={label}>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</label>
                    <Input type="number" min="0" step={step} value={value} onChange={(e) => setter(e.target.value)} placeholder={placeholder} className="mt-1 bg-secondary border-border" />
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.notesOptional")}</label>
                <Textarea value={fNotes} onChange={(e) => setFNotes(e.target.value)} placeholder={t("aiCoach.ingrPlaceholder")} rows={2} className="mt-1 bg-secondary border-border" />
              </div>

              <Button className="w-full" disabled={!fName.trim() || logFood.isPending} onClick={() => logFood.mutate()}>
                {logFood.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("aiCoach.logMealBtn")}
              </Button>
            </CardContent>
          </Card>

          {/* ── AI Nutrition Plans ────────────────────────────────────────── */}
          {(aiPlans?.nutritionPlans.length ?? 0) > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-green-500" /> {t("aiCoach.myNutritionPlans")}
              </h3>
              {aiPlans!.nutritionPlans.map((plan) => (
                <AINutritionPlanCard
                  key={plan.id}
                  plan={plan}
                  onDelete={() =>
                    apiFetch("/api/ai/my-plans", {
                      method: "DELETE",
                      body: JSON.stringify({ planId: plan.id, type: "nutrition" }),
                    }).then(() => qc.invalidateQueries({ queryKey: ["ai-plans"] }))
                      .catch((e: Error) => toast.error(e.message))
                  }
                />
              ))}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Salad className="w-4 h-4" /> {t("aiCoach.foodHistory")}
            </h3>
            {fLoading ? (
              <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-secondary/30 animate-pulse" />)}</div>
            ) : foodGroups.length > 0 ? (
              <div className="space-y-2">
                {foodGroups.map(({ date, entries }) => (
                  <FoodDayCard key={date} date={date} entries={entries} onDelete={(id) => deleteFood.mutate(id)} />
                ))}
              </div>
            ) : (
              <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
                <Salad className="w-12 h-12 mx-auto text-muted-foreground/20" />
                <p className="text-muted-foreground">{t("aiCoach.noMeals")}</p>
                <p className="text-xs text-muted-foreground">{t("aiCoach.noMealsHint")}</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Progress ─────────────────────────────────────────────────── */}
        <TabsContent value="progress" className="mt-4 space-y-4">
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" /> {t("aiCoach.progressChart")}
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  {PROGRESS_CATEGORIES.map((cat) => (
                    <button key={cat.value} onClick={() => setProgCategory(cat.value)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${progCategory === cat.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50 text-muted-foreground"}`}
                    >{t(`aiCoach.cat_${cat.value}`)}</button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <ProgressChart entries={progress} category={progCategory} noDataMsg={t("aiCoach.noChartData")} needMoreMsg={t("aiCoach.chartNeedMore")} />
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" /> {t("aiCoach.logEntry")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PROGRESS_CATEGORIES.map((cat) => (
                  <button key={cat.value} onClick={() => setProgCategory(cat.value)}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${progCategory === cat.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50 text-muted-foreground"}`}
                  >{t(`aiCoach.cat_${cat.value}`)}</button>
                ))}
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("aiCoach.valueLabel")} ({PROGRESS_CATEGORIES.find((c) => c.value === progCategory)?.unit})
                </label>
                <Input type="number" step="0.1" value={progValue} onChange={(e) => setProgValue(e.target.value)} placeholder="0" className="mt-1 bg-secondary border-border" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.notesOptional")}</label>
                <Textarea value={progNotes} onChange={(e) => setProgNotes(e.target.value)} placeholder={t("aiCoach.progressNotesPlaceholder")} rows={2} className="mt-1 bg-secondary border-border" />
              </div>
              <Button className="w-full" disabled={!progValue || isNaN(parseFloat(progValue)) || logProgress.isPending} onClick={() => logProgress.mutate()}>
                {logProgress.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("aiCoach.logEntryBtn")}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">{t("aiCoach.recentEntries")}</h3>
            {progress.slice(0, 15).length > 0 ? (
              <div className="space-y-2">
                {progress.slice(0, 15).map((p) => {
                  const cat = PROGRESS_CATEGORIES.find((c) => c.value === p.category);
                  return (
                    <div key={p.id} className="flex items-center justify-between px-4 py-3 rounded-xl bg-card border border-border hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-2 h-8 rounded-full shrink-0" style={{ background: cat?.color ?? "#6366f1" }} />
                        <div className="min-w-0">
                          <span className="font-medium text-sm capitalize">{cat?.label ?? p.category.replace(/_/g, " ")}</span>
                          {p.notes && <p className="text-xs text-muted-foreground mt-0.5 italic truncate">{p.notes}</p>}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        <span className="font-bold" style={{ color: cat?.color ?? "hsl(var(--primary))" }}>{p.value} <span className="text-xs font-normal text-muted-foreground">{p.unit}</span></span>
                        <p className="text-xs text-muted-foreground">{new Date(p.recordedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8 border-2 border-dashed border-border rounded-xl">{t("aiCoach.noEntries")}</p>
            )}
          </div>
        </TabsContent>

        {/* ── Video Analysis ────────────────────────────────────────────── */}
        <TabsContent value="video" className="mt-4 space-y-6">
          <ProGate featureName="AI Video Analysis" description="Upload your training videos and get instant AI-powered form analysis, technique scores, and personalized improvement tips.">
            <Card className="bg-card border-border border-dashed">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  {t("aiCoach.uploadVideo")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("aiCoach.videoTitleLabel")}</label>
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("aiCoach.videoTitlePlaceholder")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("aiCoach.exerciseNameLabel")}</label>
                    <Input value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} placeholder={t("aiCoach.exerciseNamePlaceholder")} />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("aiCoach.sportCategoryLabel")}</label>
                    <Select value={selectedZone} onValueChange={setSelectedZone}>
                      <SelectTrigger><SelectValue placeholder={t("aiCoach.selectCategoryPlaceholder")} /></SelectTrigger>
                      <SelectContent>
                        {zones?.map((zone) => <SelectItem key={zone.id} value={zone.id}>{zone.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("aiCoach.videoFileLabel")}</label>
                    <div
                      className="flex items-center gap-2 h-10 rounded-md border border-input bg-background px-3 text-sm cursor-pointer hover:bg-secondary/50 transition-colors"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <span className="shrink-0 text-xs font-medium bg-secondary border border-border rounded px-2 py-0.5">
                        {t("aiCoach.chooseFile")}
                      </span>
                      <span className="text-muted-foreground truncate">
                        {selectedFileName || t("aiCoach.noFileChosen")}
                      </span>
                    </div>
                    <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} className="hidden" />
                  </div>
                </div>
                <Button onClick={handleUpload} disabled={!title || !fileInputRef.current?.files?.[0] || uploadVideo.isPending} className="w-full md:w-auto">
                  {uploadVideo.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t("aiCoach.uploading")}</> : <><Upload className="w-4 h-4 mr-2" />{t("aiCoach.uploadVideoBtn")}</>}
                </Button>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <h2 className="text-xl font-heading font-semibold">{t("aiCoach.yourTrainingVideos")}</h2>
              {videosLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : !videos?.length ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <Video className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>{t("aiCoach.noVideosLogged")}</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {videos.map((video) => {
                    const analysis = getAnalysisForVideo(video.id);
                    return (
                      <Card key={video.id} className="bg-card border-border">
                        <CardContent className="p-4 space-y-4">
                          <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                            <video src={video.video_url} controls className="w-full h-full object-cover" />
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-medium">{video.title}</h3>
                              <p className="text-sm text-muted-foreground">{formatDistanceToNow(new Date(video.created_at), { addSuffix: true })}</p>
                            </div>
                            <div className="flex items-center gap-1">
                              {video.status === "completed" && <CheckCircle className="w-5 h-5 text-green-500" />}
                              {video.status === "analyzing" && <Loader2 className="w-5 h-5 text-primary animate-spin" />}
                              {video.status === "failed" && <AlertCircle className="w-5 h-5 text-destructive" />}
                            </div>
                          </div>
                          {analysis ? (
                            <div className="space-y-3 p-3 rounded-lg bg-muted/50">
                              <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /><span className="font-medium">{t("aiCoach.aiAnalysis")}</span></div>
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div><div className="text-2xl font-bold text-primary">{analysis.overall_score}</div><div className="text-xs text-muted-foreground">{t("aiCoach.scoreOverall")}</div></div>
                                <div><div className="text-2xl font-bold">{analysis.form_score}</div><div className="text-xs text-muted-foreground">{t("aiCoach.scoreForm")}</div></div>
                                <div><div className="text-2xl font-bold">{analysis.technique_score}</div><div className="text-xs text-muted-foreground">{t("aiCoach.scoreTechnique")}</div></div>
                              </div>
                              <Progress value={analysis.overall_score ?? 0} className="h-2" />
                              {analysis.feedback && <p className="text-sm">{analysis.feedback}</p>}
                              {Array.isArray(analysis.improvements) && analysis.improvements.length > 0 && (
                                <ul className="text-sm text-muted-foreground space-y-1">
                                  {analysis.improvements.slice(0, 3).map((imp, i) => <li key={i} className="flex gap-2"><span className="text-primary">•</span>{String(imp)}</li>)}
                                </ul>
                              )}
                            </div>
                          ) : video.status === "pending" ? (
                            <Button onClick={() => handleAnalyze(video)} disabled={analyzeVideo.isPending} className="w-full">
                              {analyzeVideo.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t("aiCoach.analyzingBtn")}</> : <><Brain className="w-4 h-4 mr-2" />{t("aiCoach.analyzeWithAI")}</>}
                            </Button>
                          ) : null}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </ProGate>
        </TabsContent>

        {/* ── Pose Estimation ───────────────────────────────────────────── */}
        <TabsContent value="pose" className="mt-4">
          <ProGate featureName="AI Pose Estimation" description="Real-time form correction and rep counting via your webcam, powered by on-device AI.">
            <PoseEstimator onSessionSaved={() => qc.invalidateQueries({ queryKey: ["workouts"] })} />
          </ProGate>
        </TabsContent>

        {/* ── AI Plan Generator ─────────────────────────────────────────── */}
        <TabsContent value="generate" className="mt-4">
          <ProGate featureName="AI Plan Generator" description="Let AI build a personalized training and nutrition plan based on your goals and fitness level.">
            <Card className="bg-card border-border shadow-premium">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-primary" /> {t("aiCoach.planGeneratorTitle")}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("aiCoach.planGeneratorDesc")}
                </p>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {genResult ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                      <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />
                      <div>
                        <p className="font-semibold text-green-400">{t("aiCoach.planGeneratedTitle")}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{t("aiCoach.planGeneratedDesc")}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Button variant="outline" onClick={() => setGenResult(null)} className="gap-2">
                        <RefreshCw className="w-4 h-4" /> {t("aiCoach.generateAnother")}
                      </Button>
                      <Button asChild className="gap-2">
                        <a href="/coach-dashboard">{t("aiCoach.viewMyPlans")}</a>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.yourGoalLabel")}</label>
                        <Input
                          value={genGoal}
                          onChange={(e) => setGenGoal(e.target.value)}
                          placeholder={t("aiCoach.yourGoalPlaceholder")}
                          className="mt-1 bg-secondary border-border"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.fitnessLevelLabel")}</label>
                        <Select value={genLevel} onValueChange={setGenLevel}>
                          <SelectTrigger className="mt-1 bg-secondary border-border">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="beginner">{t("aiCoach.beginner")}</SelectItem>
                            <SelectItem value="intermediate">{t("aiCoach.intermediate")}</SelectItem>
                            <SelectItem value="advanced">{t("aiCoach.advanced")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.daysPerWeekLabel")}</label>
                        <Select value={genDays} onValueChange={setGenDays}>
                          <SelectTrigger className="mt-1 bg-secondary border-border">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {["2","3","4","5","6"].map((d) => (
                              <SelectItem key={d} value={d}>{t("aiCoach.daysPerWeek", { days: d })}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.equipmentLabel")}</label>
                        <Select value={genEquipment} onValueChange={setGenEquipment}>
                          <SelectTrigger className="mt-1 bg-secondary border-border">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t("aiCoach.equipNone")}</SelectItem>
                            <SelectItem value="dumbbells">{t("aiCoach.equipDumbbells")}</SelectItem>
                            <SelectItem value="gym">{t("aiCoach.equipGym")}</SelectItem>
                            <SelectItem value="home gym">{t("aiCoach.equipHomeGym")}</SelectItem>
                            <SelectItem value="resistance bands">{t("aiCoach.equipBands")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.injuriesLabel")}</label>
                      <Input
                        value={genInjuries}
                        onChange={(e) => setGenInjuries(e.target.value)}
                        placeholder={t("aiCoach.injuriesPlaceholder")}
                        className="mt-1 bg-secondary border-border"
                      />
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 border border-border">
                      <button
                        onClick={() => setGenNutrition(!genNutrition)}
                        className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${genNutrition ? "bg-primary" : "bg-muted"}`}
                      >
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${genNutrition ? "translate-x-4" : "translate-x-0.5"}`} />
                      </button>
                      <div>
                        <p className="text-sm font-medium">{t("aiCoach.includeNutrition")}</p>
                        <p className="text-xs text-muted-foreground">{t("aiCoach.includeNutritionDesc")}</p>
                      </div>
                    </div>

                    <Button
                      className="w-full gap-2"
                      disabled={!genGoal.trim() || generatePlan.isPending}
                      onClick={() => generatePlan.mutate()}
                    >
                      {generatePlan.isPending ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> {t("aiCoach.generatingBtn")}</>
                      ) : (
                        <><Wand2 className="w-4 h-4" /> {t("aiCoach.generateBtn")}</>
                      )}
                    </Button>
                    {generatePlan.isPending && (
                      <p className="text-xs text-center text-muted-foreground animate-pulse">
                        {t("aiCoach.generatingHint")}
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </ProGate>

          {/* ── Saved AI Plans ──────────────────────────────────────────── */}
          {(aiPlans?.trainingPlans.length ?? 0) > 0 || (aiPlans?.nutritionPlans.length ?? 0) > 0 ? (
            <div className="space-y-4 mt-4">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Wand2 className="w-4 h-4" /> {t("aiCoach.myAIPlans")}
              </h3>

              {/* Training plans */}
              {aiPlans?.trainingPlans.map((plan) => (
                <AIPlanCard
                  key={plan.id}
                  plan={plan}
                  onDelete={() =>
                    apiFetch("/api/ai/my-plans", {
                      method: "DELETE",
                      body: JSON.stringify({ planId: plan.id, type: "training" }),
                    }).then(() => qc.invalidateQueries({ queryKey: ["ai-plans"] }))
                      .catch((e: Error) => toast.error(e.message))
                  }
                />
              ))}

              {/* Nutrition plans */}
              {aiPlans?.nutritionPlans.map((plan) => (
                <AINutritionPlanCard
                  key={plan.id}
                  plan={plan}
                  onDelete={() =>
                    apiFetch("/api/ai/my-plans", {
                      method: "DELETE",
                      body: JSON.stringify({ planId: plan.id, type: "nutrition" }),
                    }).then(() => qc.invalidateQueries({ queryKey: ["ai-plans"] }))
                      .catch((e: Error) => toast.error(e.message))
                  }
                />
              ))}
            </div>
          ) : null}
        </TabsContent>

        {/* ── Recovery Suggestions ──────────────────────────────────────── */}
        <TabsContent value="recovery" className="mt-4 space-y-4">
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" /> {t("aiCoach.recoveryAdvisor")}
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchRecovery}
                  disabled={recoveryLoading}
                  className="gap-2"
                >
                  {recoveryLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  {recoveryData ? t("aiCoach.refresh") : t("aiCoach.analyzeNow")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {t("aiCoach.recoveryDesc")}
              </p>
            </CardHeader>
            <CardContent className="pt-4">
              {!recoveryData && !recoveryLoading && (
                <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
                  <Activity className="w-12 h-12 mx-auto text-muted-foreground/20" />
                  <p className="text-muted-foreground">{t("aiCoach.clickAnalyze")}</p>
                  <p className="text-xs text-muted-foreground">{t("aiCoach.basedOnLogs")}</p>
                </div>
              )}

              {recoveryLoading && (
                <div className="py-16 text-center space-y-3">
                  <Loader2 className="w-10 h-10 mx-auto animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground animate-pulse">{t("aiCoach.analyzingLoad")}</p>
                </div>
              )}

              {recoveryData && !recoveryLoading && (
                <div className="space-y-5">
                  {/* Status card */}
                  <div
                    className="flex items-center gap-4 p-5 rounded-xl border"
                    style={{ borderColor: recoveryData.color + "40", background: recoveryData.color + "10" }}
                  >
                    <span className="text-4xl">{recoveryData.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-xl" style={{ color: recoveryData.color }}>{t(`recoveryStatus.${recoveryData.status}`)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{t("aiCoach.loadScore", { score: recoveryData.score })}</p>
                    </div>
                    <div className="w-16 h-16 rounded-full border-4 flex items-center justify-center shrink-0"
                      style={{ borderColor: recoveryData.color }}
                    >
                      <span className="font-bold text-lg" style={{ color: recoveryData.color }}>{recoveryData.score}</span>
                    </div>
                  </div>

                  {/* Stats row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: t("aiCoach.daysTrained"), value: `${recoveryData.stats.daysWorked}/7` },
                      { label: t("aiCoach.totalSets"), value: String(recoveryData.stats.totalSets) },
                      { label: t("aiCoach.exercisesLabel2"), value: String(recoveryData.stats.totalExercises) },
                      { label: t("aiCoach.streakLabel"), value: `${recoveryData.stats.streak}d` },
                    ].map(({ label, value }) => (
                      <div key={label} className="px-4 py-3 rounded-xl bg-secondary/40 border border-border text-center">
                        <p className="text-xl font-bold">{value}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                      </div>
                    ))}
                  </div>

                  {/* AI explanation */}
                  <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Brain className="w-3.5 h-3.5" /> {t("aiCoach.aiAnalysis")}
                    </p>
                    <p className="text-sm leading-relaxed">{recoveryData.explanation}</p>
                  </div>

                  {/* Suggestions */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("aiCoach.recommendations")}</p>
                    {recoveryData.suggestions.map((s, i) => (
                      <div key={i} className="flex items-start gap-3 px-4 py-3 rounded-xl bg-card border border-border">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <p className="text-sm">{s}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AICoach;
