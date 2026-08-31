"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar as CalendarWidget } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Dumbbell, Salad, Plus, Trash2, ChevronDown, ChevronRight, X, Flame,
  Calculator, Sparkles, Download, Upload, CircleHelp, Copy, CalendarRange, Calendar,
  Trash, List, CalendarDays, Pencil, Check,
} from "lucide-react";
import { format, addDays, addWeeks, startOfWeek } from "date-fns";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useTranslation } from "react-i18next";
import { AIBioRhythmAdjuster } from "@/components/training/AIBioRhythmAdjuster";
import { AIWorkoutRefiner } from "@/components/training/AIWorkoutRefiner";
import { AIWorkoutSuccessModal } from "@/components/training/AIWorkoutSuccessModal";
import { AIMacroEstimator } from "@/components/training/AIMacroEstimator";
import { AIPlanRecalibration } from "@/components/training/AIPlanRecalibration";
import { AIVoiceLogger } from "@/components/training/AIVoiceLogger";
import { NUTRITION_GOALS, calcNutritionTargets, type NutritionTargets } from "@/lib/nutrition";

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

// ─── Excel import / export (SheetJS) ─────────────────────────────────────────
// Lets a user download their training & food logs as a ready-to-edit .xlsx
// template, then re-import an edited (or freshly-written) copy of that same
// file to bulk-add workouts and meals — mirroring the coach's plan import/export.

// Meal Time is free text in the data model (just shown as a badge) — common
// labels are Breakfast/Lunch/Dinner/Snack, but real logs use all sorts of
// variants ("Night (22:30)", "Pre-workout", "Midnight snack"...), so we only
// suggest the common ones in the schema sheet and don't block import on them.
const MEAL_TIME_EXAMPLES = ["Breakfast", "Lunch", "Dinner", "Snack", "Night", "Pre-workout"];

const LOGS_SCHEMA = [
  ["Workouts sheet — column reference", "", "", ""],
  ["", "", "", ""],
  ["Column", "Required", "Type", "Notes"],
  ["Date", "YES", "Date (YYYY-MM-DD)", "Day the session happened, e.g. 2026-06-01"],
  ["Workout Title", "YES", "Text", "Name of the session, e.g. Push Day"],
  ["Notes", "No", "Text", "Optional notes about the session"],
  ["Exercise Name", "YES", "Text", "Name of the exercise, e.g. Bench Press"],
  ["Sets", "YES", "Number", "Positive whole number, e.g. 3"],
  ["Reps", "No", "Text", "Number or range, e.g. 8 or 8-12"],
  ["Duration (s)", "No", "Number", "Duration in seconds (cardio-style exercises)"],
  ["Rest (s)", "No", "Number", "Rest time in seconds, e.g. 60"],
  ["", "", "", ""],
  ["Tip: rows that share the same Date + Workout Title are grouped into one session — list each exercise on its own row.", "", "", ""],
  ["", "", "", ""],
  ["Meals sheet — column reference", "", "", ""],
  ["", "", "", ""],
  ["Column", "Required", "Type", "Notes"],
  ["Date", "YES", "Date (YYYY-MM-DD)", "Day the meal was eaten"],
  ["Meal Time", "No", "Text", `Free text — anything you like, e.g. ${MEAL_TIME_EXAMPLES.join(", ")}, with or without a clock time like "Breakfast (07:30)"`],
  ["Meal / Food", "YES", "Text", "Name of the meal, e.g. Grilled Chicken & Rice"],
  ["Calories", "No", "Number", "Total calories, e.g. 450"],
  ["Protein (g)", "No", "Number", "Grams of protein, e.g. 35"],
  ["Carbs (g)", "No", "Number", "Grams of carbohydrates, e.g. 50"],
  ["Fats (g)", "No", "Number", "Grams of fats, e.g. 12"],
  ["Notes", "No", "Text", "Optional notes / ingredients"],
];

const EXAMPLE_WORKOUT_ROWS = [
  ["2026-06-01", "Push Day", "Felt strong today", "Bench Press", 3, "8-10", "", 90],
  ["2026-06-01", "Push Day", "Felt strong today", "Shoulder Press", 3, "10", "", 60],
  ["2026-06-03", "Leg Day", "", "Squat", 4, "6", "", 120],
];

const EXAMPLE_MEAL_ROWS = [
  ["2026-06-01", "Breakfast", "Oats with banana & peanut butter", 420, 18, 55, 14, ""],
  ["2026-06-01", "Lunch", "Grilled chicken, rice & veggies", 650, 45, 70, 16, "meal-prepped"],
  ["2026-06-01", "Snack", "Greek yogurt & almonds", 230, 16, 12, 11, ""],
];

function fmtLogDate(iso: string) {
  return format(new Date(iso), "yyyy-MM-dd");
}

function parseLogDateCell(val: any): string | null {
  if (val instanceof Date) return val.toISOString();
  const s = String(val ?? "").trim();
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

async function buildLogsXlsx(workouts: WorkoutLog[], meals: FoodEntry[]): Promise<Blob> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  // Sheet 1 — Info
  const info = XLSX.utils.aoa_to_sheet([
    ["Export Type", "Training & Food Log"],
    ["Exported At", format(new Date(), "yyyy-MM-dd HH:mm")],
    ["Workouts",    String(workouts.length)],
    ["Meals",       String(meals.length)],
  ]);
  info["!cols"] = [{ wch: 14 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, info, "Info");

  // Sheet 2 — Workouts (one row per exercise; rows sharing Date + Title = one session)
  const workoutHeader = ["Date", "Workout Title", "Notes", "Exercise Name", "Sets", "Reps", "Duration (s)", "Rest (s)"];
  const workoutDataRows = workouts.flatMap((w) =>
    w.exercises.length > 0
      ? w.exercises.map((e) => [fmtLogDate(w.loggedAt), w.title, w.notes ?? "", e.name, e.sets, e.reps ?? "", e.duration ?? "", e.rest ?? ""])
      : [[fmtLogDate(w.loggedAt), w.title, w.notes ?? "", "", "", "", "", ""]]
  );
  const workoutWs = XLSX.utils.aoa_to_sheet([
    workoutHeader,
    ...(workoutDataRows.length > 0 ? workoutDataRows : EXAMPLE_WORKOUT_ROWS),
  ]);
  workoutWs["!cols"] = [{ wch: 12 }, { wch: 22 }, { wch: 28 }, { wch: 24 }, { wch: 8 }, { wch: 10 }, { wch: 13 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, workoutWs, "Workouts");

  // Sheet 3 — Meals
  const mealHeader = ["Date", "Meal Time", "Meal / Food", "Calories", "Protein (g)", "Carbs (g)", "Fats (g)", "Notes"];
  const mealDataRows = meals.map((m) => [
    fmtLogDate(m.loggedAt), m.mealTime ?? "", m.name, m.calories ?? "", m.protein ?? "", m.carbs ?? "", m.fats ?? "", m.notes ?? "",
  ]);
  const mealWs = XLSX.utils.aoa_to_sheet([
    mealHeader,
    ...(mealDataRows.length > 0 ? mealDataRows : EXAMPLE_MEAL_ROWS),
  ]);
  mealWs["!cols"] = [{ wch: 12 }, { wch: 14 }, { wch: 30 }, { wch: 10 }, { wch: 12 }, { wch: 11 }, { wch: 10 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, mealWs, "Meals");

  // Sheet 4 — Schema (read-only reference / format example)
  const schemaWs = XLSX.utils.aoa_to_sheet(LOGS_SCHEMA);
  schemaWs["!cols"] = [{ wch: 16 }, { wch: 12 }, { wch: 18 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(wb, schemaWs, "Schema (Read Only)");

  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

interface ParsedWorkoutRow {
  title: string; notes: string | null; loggedAt: string;
  exercises: { name: string; sets: number; reps: string | null; duration: number | null; rest: number | null }[];
}
interface ParsedMealRow {
  name: string; mealTime: string | null; loggedAt: string;
  calories: number | null; protein: number | null; carbs: number | null; fats: number | null; notes: string | null;
}
interface ParsedLogs { workouts: ParsedWorkoutRow[]; meals: ParsedMealRow[] }

async function parseLogsXlsx(file: File): Promise<ParsedLogs> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", cellDates: true });

  const dataRows = (sheetName: string): any[][] | null => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return null;
    const all: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    return all.slice(1).filter((r) => r.some((c) => String(c ?? "").trim() !== ""));
  };

  const workoutRows = dataRows("Workouts");
  const mealRows = dataRows("Meals");
  if (!workoutRows && !mealRows) {
    throw new Error('Missing "Workouts" and "Meals" sheets. Use a file exported from this page as your starting template.');
  }

  // Group consecutive rows that share the same Date + Workout Title into one session
  const workouts: ParsedWorkoutRow[] = [];
  (workoutRows ?? []).forEach((r) => {
    const loggedAt = parseLogDateCell(r[0]);
    const title = String(r[1] ?? "").trim();
    if (!loggedAt && !title) return;
    const last = workouts[workouts.length - 1];
    const sameSession = last && loggedAt && last.loggedAt === loggedAt && last.title === title;
    const session: ParsedWorkoutRow = sameSession
      ? last
      : { title, notes: String(r[2] ?? "").trim() || null, loggedAt: loggedAt ?? new Date().toISOString(), exercises: [] };
    if (!sameSession) workouts.push(session);

    const exName = String(r[3] ?? "").trim();
    if (exName) {
      session.exercises.push({
        name: exName,
        sets: r[4] !== "" ? Number(r[4]) : 1,
        reps: r[5] !== "" ? String(r[5]).trim() : null,
        duration: r[6] !== "" ? Number(r[6]) : null,
        rest: r[7] !== "" ? Number(r[7]) : null,
      });
    }
  });

  const meals: ParsedMealRow[] = (mealRows ?? [])
    .map((r) => ({
      loggedAt: parseLogDateCell(r[0]) ?? new Date().toISOString(),
      mealTime: String(r[1] ?? "").trim() || null,
      name: String(r[2] ?? "").trim(),
      calories: r[3] !== "" ? Number(r[3]) : null,
      protein:  r[4] !== "" ? Number(r[4]) : null,
      carbs:    r[5] !== "" ? Number(r[5]) : null,
      fats:     r[6] !== "" ? Number(r[6]) : null,
      notes:    String(r[7] ?? "").trim() || null,
    }))
    .filter((m) => m.name);

  return { workouts, meals };
}

function validateParsedLogs(parsed: ParsedLogs): string[] {
  const errors: string[] = [];

  parsed.workouts.forEach((w, i) => {
    const label = w.title || `#${i + 1}`;
    if (!w.title) errors.push(`Workout ${label}: Workout Title is required.`);
    if (!w.loggedAt) errors.push(`Workout ${label}: a valid Date (YYYY-MM-DD) is required.`);
    if (w.exercises.length === 0) errors.push(`Workout "${label}": needs at least one exercise row.`);
    w.exercises.forEach((e, j) => {
      if (!e.name) errors.push(`Workout "${label}", row ${j + 1}: Exercise Name is required.`);
      if (!e.sets || isNaN(e.sets) || e.sets < 1) errors.push(`Workout "${label}", exercise "${e.name || j + 1}": Sets must be a positive number.`);
    });
  });

  parsed.meals.forEach((m, i) => {
    const label = m.name || `#${i + 1}`;
    if (!m.name) errors.push(`Meal ${label}: "Meal / Food" is required.`);
    (["calories", "protein", "carbs", "fats"] as const).forEach((key) => {
      const val = m[key];
      if (val != null && (isNaN(val) || val < 0)) errors.push(`Meal "${label}": ${key} must be a non-negative number.`);
    });
  });

  return errors;
}

// ─── Workout day card ─────────────────────────────────────────────────────────

function WorkoutDayCard({
  date, logs, onDelete, onCopy, onUpdate, selectedIds, onToggleSelect,
}: {
  date: string; logs: WorkoutLog[]; onDelete: (id: string) => void;
  onCopy?: (log: WorkoutLog) => void;
  onUpdate: (id: string, data: { title: string; notes: string | null }) => void;
  selectedIds: Set<string>; onToggleSelect: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const label = format(new Date(date), "EEEE, MMM d, yyyy");

  const startEdit = (log: WorkoutLog) => {
    setEditingId(log.id);
    setEditTitle(log.title);
    setEditNotes(log.notes ?? "");
  };
  const cancelEdit = () => setEditingId(null);
  const saveEdit = (id: string) => {
    onUpdate(id, { title: editTitle.trim(), notes: editNotes.trim() || null });
    setEditingId(null);
  };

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
              {editingId === log.id ? (
                <div className="space-y-2">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Workout name"
                    className="bg-secondary border-border text-sm h-8"
                  />
                  <Textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Notes — visible to your AI Coach"
                    rows={2}
                    className="bg-secondary border-border text-sm"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" className="h-7 text-xs gap-1" disabled={!editTitle.trim()} onClick={() => saveEdit(log.id)}>
                      <Check className="w-3.5 h-3.5" /> Save
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={cancelEdit}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      checked={selectedIds.has(log.id)}
                      onCheckedChange={() => onToggleSelect(log.id)}
                      className="mt-0.5"
                      aria-label={`Select ${log.title}`}
                    />
                    <div>
                      <p className="font-semibold text-sm">{log.title}</p>
                      {log.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{log.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => startEdit(log)}
                      title="Edit workout / note"
                      className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {onCopy && (
                      <button
                        onClick={() => onCopy(log)}
                        title="Copy workout to today"
                        className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onDelete(log.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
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
  date, entries, onDelete, onCopyDay, onUpdate, selectedIds, onToggleSelect,
}: {
  date: string; entries: FoodEntry[]; onDelete: (id: string) => void;
  onCopyDay?: (entries: FoodEntry[]) => void;
  onUpdate: (id: string, data: { name: string; mealTime: string | null; calories: string; protein: string; carbs: string; fats: string; notes: string | null }) => void;
  selectedIds: Set<string>; onToggleSelect: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const label = format(new Date(date), "EEEE, MMM d, yyyy");
  const totalCal = entries.reduce((s, e) => s + (e.calories ?? 0), 0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editMealTime, setEditMealTime] = useState("");
  const [editCal, setEditCal] = useState("");
  const [editProtein, setEditProtein] = useState("");
  const [editCarbs, setEditCarbs] = useState("");
  const [editFats, setEditFats] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const startEdit = (entry: FoodEntry) => {
    setEditingId(entry.id);
    setEditName(entry.name);
    setEditMealTime(entry.mealTime ?? "");
    setEditCal(entry.calories != null ? String(entry.calories) : "");
    setEditProtein(entry.protein != null ? String(entry.protein) : "");
    setEditCarbs(entry.carbs != null ? String(entry.carbs) : "");
    setEditFats(entry.fats != null ? String(entry.fats) : "");
    setEditNotes(entry.notes ?? "");
  };
  const cancelEdit = () => setEditingId(null);
  const saveEdit = (id: string) => {
    onUpdate(id, {
      name: editName.trim(), mealTime: editMealTime || null,
      calories: editCal, protein: editProtein, carbs: editCarbs, fats: editFats,
      notes: editNotes.trim() || null,
    });
    setEditingId(null);
  };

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
          {onCopyDay && (
            <button
              onClick={(e) => { e.stopPropagation(); onCopyDay(entries); }}
              title="Copy all meals to today"
              className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>
      {open && (
        <div className="divide-y divide-border">
          {entries.map((entry) => (
            <div key={entry.id} className="px-4 py-3">
              {editingId === entry.id ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Meal / Food"
                      className="bg-secondary border-border text-sm h-8"
                    />
                    <Input
                      value={editMealTime}
                      onChange={(e) => setEditMealTime(e.target.value)}
                      placeholder="Meal time"
                      className="bg-secondary border-border text-sm h-8"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <Input type="number" min="0" value={editCal} onChange={(e) => setEditCal(e.target.value)} placeholder="kcal" className="bg-secondary border-border text-sm h-8" />
                    <Input type="number" min="0" step="0.1" value={editProtein} onChange={(e) => setEditProtein(e.target.value)} placeholder="protein g" className="bg-secondary border-border text-sm h-8" />
                    <Input type="number" min="0" step="0.1" value={editCarbs} onChange={(e) => setEditCarbs(e.target.value)} placeholder="carbs g" className="bg-secondary border-border text-sm h-8" />
                    <Input type="number" min="0" step="0.1" value={editFats} onChange={(e) => setEditFats(e.target.value)} placeholder="fats g" className="bg-secondary border-border text-sm h-8" />
                  </div>
                  <Textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Notes — visible to your AI Coach"
                    rows={2}
                    className="bg-secondary border-border text-sm"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" className="h-7 text-xs gap-1" disabled={!editName.trim()} onClick={() => saveEdit(entry.id)}>
                      <Check className="w-3.5 h-3.5" /> Save
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={cancelEdit}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedIds.has(entry.id)}
                        onCheckedChange={() => onToggleSelect(entry.id)}
                        aria-label={`Select ${entry.name}`}
                      />
                      <Salad className="w-4 h-4 text-green-500 shrink-0" />
                      <p className="font-medium text-sm">{entry.name}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {entry.mealTime && (
                        <Badge variant="outline" className="text-xs">{entry.mealTime}</Badge>
                      )}
                      <button
                        onClick={() => startEdit(entry)}
                        title="Edit meal / note"
                        className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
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
                </>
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

// ─── Programme builder types ──────────────────────────────────────────────────
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type Weekday = typeof WEEKDAYS[number];
interface ProgrammeDay { day: Weekday; workoutName: string; notes: string; }
interface ProgrammeMeal { day: Weekday; mealName: string; mealTime: string; notes: string; }

export default function TrainingPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const driverRef = useRef<any>(null);
  const hasSeenTour = useRef(false);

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

  // ── Daily targets calculator state ──
  const [tgWeight, setTgWeight] = useState("");
  const [tgHeight, setTgHeight] = useState("");
  const [tgGoal, setTgGoal] = useState<string>("maintain");
  const [tgTargets, setTgTargets] = useState<NutritionTargets | null>(null);
  const [aiTip, setAiTip] = useState("");
  const [aiTipLoading, setAiTipLoading] = useState(false);

  // ── Excel import / export state ──
  const importFileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importAnalysis, setImportAnalysis] = useState("");
  const [analyzingImport, setAnalyzingImport] = useState(false);

  // ── Success Modal state ──
  const [showCelebration, setShowCelebration] = useState(false);
  const [lastLoggedWorkout, setLastLoggedWorkout] = useState<any>(null);

  // ── Programme builder state ──
  const [progDays, setProgDays] = useState<ProgrammeDay[]>([
    { day: "Monday", workoutName: "Push Day", notes: "Chest, Shoulders, Triceps" },
    { day: "Wednesday", workoutName: "Pull Day", notes: "Back, Biceps" },
    { day: "Friday", workoutName: "Leg Day", notes: "Quads, Hamstrings, Glutes" },
  ]);
  const [progStartDate, setProgStartDate] = useState(format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd"));
  const [progWeeks, setProgWeeks] = useState("4");
  const [progBulkLoading, setProgBulkLoading] = useState(false);

  // ── Meal programme builder state (shares the period settings above) ──
  const [progMeals, setProgMeals] = useState<ProgrammeMeal[]>([
    { day: "Monday", mealName: "Grilled Chicken & Rice", mealTime: "Lunch", notes: "" },
    { day: "Wednesday", mealName: "Salmon & Veggies", mealTime: "Dinner", notes: "" },
    { day: "Friday", mealName: "Oats & Protein Shake", mealTime: "Breakfast", notes: "" },
  ]);
  const [progMealBulkLoading, setProgMealBulkLoading] = useState(false);
  const [weekFillMealName, setWeekFillMealName] = useState("");
  const [weekFillMealTime, setWeekFillMealTime] = useState("");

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

  const updateWorkout = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { title: string; notes: string | null } }) =>
      apiFetch(`/api/workouts/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workouts"] });
      toast({ title: "Workout updated" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // ── Bulk-select & delete for workout history ──
  const [selectedWorkoutIds, setSelectedWorkoutIds] = useState<Set<string>>(new Set());
  const toggleSelectWorkout = useCallback((id: string) => {
    setSelectedWorkoutIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const bulkDeleteWorkouts = useMutation({
    mutationFn: (ids: string[]) =>
      Promise.all(ids.map((id) => apiFetch(`/api/workouts/${id}`, { method: "DELETE" }))),
    onSuccess: (_data, ids) => {
      qc.invalidateQueries({ queryKey: ["workouts"] });
      setSelectedWorkoutIds(new Set());
      toast({ title: `${ids.length} workout${ids.length !== 1 ? "s" : ""} deleted` });
    },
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

  const updateFood = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string; mealTime: string | null; calories: string; protein: string; carbs: string; fats: string; notes: string | null } }) =>
      apiFetch(`/api/food-log/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["food-log"] });
      toast({ title: "Meal updated" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // ── Bulk-select & delete for food history ──
  const [selectedFoodIds, setSelectedFoodIds] = useState<Set<string>>(new Set());
  const toggleSelectFood = useCallback((id: string) => {
    setSelectedFoodIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const bulkDeleteFood = useMutation({
    mutationFn: (ids: string[]) =>
      Promise.all(ids.map((id) => apiFetch(`/api/food-log/${id}`, { method: "DELETE" }))),
    onSuccess: (_data, ids) => {
      qc.invalidateQueries({ queryKey: ["food-log"] });
      setSelectedFoodIds(new Set());
      toast({ title: `${ids.length} meal${ids.length !== 1 ? "s" : ""} deleted` });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // ── Group by date ──
  const workoutGroups = groupByDate(workouts);
  const foodGroups = groupByDate(foodEntries);

  // ── Workout History: list vs calendar view ──
  const [historyView, setHistoryView] = useState<"list" | "calendar">("list");
  const [selectedHistoryDate, setSelectedHistoryDate] = useState<Date | undefined>(undefined);
  const workoutDatesSet = useMemo(
    () => new Set(workouts.map((w) => format(new Date(w.loggedAt), "yyyy-MM-dd"))),
    [workouts]
  );
  const selectedDateKey = selectedHistoryDate ? format(selectedHistoryDate, "yyyy-MM-dd") : null;
  const selectedDateLogs = useMemo(
    () => (selectedDateKey ? workouts.filter((w) => format(new Date(w.loggedAt), "yyyy-MM-dd") === selectedDateKey) : []),
    [workouts, selectedDateKey]
  );

  // ── Food History: list vs calendar view ──
  const [foodHistoryView, setFoodHistoryView] = useState<"list" | "calendar">("list");
  const [selectedFoodHistoryDate, setSelectedFoodHistoryDate] = useState<Date | undefined>(undefined);
  const foodDatesSet = useMemo(
    () => new Set(foodEntries.map((f) => format(new Date(f.loggedAt), "yyyy-MM-dd"))),
    [foodEntries]
  );
  const selectedFoodDateKey = selectedFoodHistoryDate ? format(selectedFoodHistoryDate, "yyyy-MM-dd") : null;
  const selectedFoodDateEntries = useMemo(
    () => (selectedFoodDateKey ? foodEntries.filter((f) => format(new Date(f.loggedAt), "yyyy-MM-dd") === selectedFoodDateKey) : []),
    [foodEntries, selectedFoodDateKey]
  );

  // ── Programme builder: pick a meal name from previously logged meals ──
  const latestFoodByName = useMemo(() => {
    const map = new Map<string, FoodEntry>();
    for (const f of foodEntries) {
      if (f.name && !map.has(f.name)) map.set(f.name, f);
    }
    return map;
  }, [foodEntries]);
  const pastMealNames = useMemo(() => Array.from(latestFoodByName.keys()), [latestFoodByName]);

  // ── Programme builder: pick a workout name from previously logged workouts ──
  // (keeps the most recent log per title, since `workouts` is sorted loggedAt desc)
  const latestLogByTitle = useMemo(() => {
    const map = new Map<string, WorkoutLog>();
    for (const w of workouts) {
      if (w.title && !map.has(w.title)) map.set(w.title, w);
    }
    return map;
  }, [workouts]);
  const pastWorkoutTitles = useMemo(() => Array.from(latestLogByTitle.keys()), [latestLogByTitle]);

  // ── Pick up exercises queued from the Exercise Library ("Add to My Workout") ──
  useEffect(() => {
    const raw = sessionStorage.getItem("prefill_exercise");
    if (!raw) return;
    sessionStorage.removeItem("prefill_exercise");
    try {
      const queued: { name: string; sets?: string; reps?: string; duration?: string; rest?: string }[] = JSON.parse(raw);
      if (!Array.isArray(queued) || queued.length === 0) return;
      setExercises((prev) => {
        const base = prev.filter((e) => e.name.trim());
        return [
          ...base,
          ...queued.map((e) => ({
            name: e.name,
            sets: e.sets || "3",
            reps: e.reps || "10",
            duration: e.duration || "",
            rest: e.rest || "",
          })),
        ];
      });
      toast({ title: queued.length > 1 ? "Exercises added to your workout" : "Exercise added to your workout" });
    } catch {
      // ignore malformed payloads
    }
  }, [toast]);

  // ── Exercise helpers ──
  const updateEx = (i: number, field: keyof ExerciseRow, val: string) =>
    setExercises((prev) => prev.map((ex, idx) => idx === i ? { ...ex, [field]: val } : ex));
  const removeEx = (i: number) => setExercises((prev) => prev.filter((_, idx) => idx !== i));

  // ── Daily targets calculator helpers ──
  const handleCalcMyTargets = () => {
    const weightKg = Number(tgWeight);
    const heightCm = Number(tgHeight);
    if (!weightKg || !heightCm) {
      toast({ title: t("training.enterBodyStatsFirst", "Enter your weight and height first"), variant: "destructive" });
      return;
    }
    setTgTargets(calcNutritionTargets(weightKg, heightCm, tgGoal));
    toast({ title: t("training.targetsCalculated", "Daily targets calculated — use them as a guide for your meals!") });
  };

  const handleAiNutritionTip = async () => {
    const weightKg = Number(tgWeight);
    const heightCm = Number(tgHeight);
    if (!weightKg || !heightCm) {
      toast({ title: t("training.enterBodyStatsFirst", "Enter your weight and height first"), variant: "destructive" });
      return;
    }
    setAiTipLoading(true);
    try {
      const goalInfo = NUTRITION_GOALS.find((g) => g.value === tgGoal);
      const targets = tgTargets ?? calcNutritionTargets(weightKg, heightCm, tgGoal);
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "nutrition_suggestion",
          prompt: `Give this person practical nutrition advice. They weigh ${weightKg}kg, are ${heightCm}cm tall, and their goal is to ${(goalInfo?.label ?? "maintain weight").toLowerCase()}. Their estimated daily targets are about ${targets.calories} kcal, ${targets.protein}g protein, ${targets.carbs}g carbs and ${targets.fats}g fats. Give 3-4 short, practical tips for hitting these targets with everyday meals. Keep it concise, friendly and actionable.`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.result) throw new Error(data.error || "No suggestion returned");
      setAiTip(data.result);
    } catch (e: any) {
      toast({ title: t("common.error"), description: e.message, variant: "destructive" });
    } finally {
      setAiTipLoading(false);
    }
  };

  // ── Excel export: download current logs as a ready-to-edit .xlsx template ──
  const handleExportLogs = async () => {
    try {
      const blob = await buildLogsXlsx(workouts, foodEntries);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `training_food_log_${format(new Date(), "yyyy-MM-dd")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: t("training.exportReady", "Export ready — check your downloads.") });
    } catch (e: any) {
      toast({ title: t("common.error"), description: e.message, variant: "destructive" });
    }
  };

  // ── AI analysis of a freshly-imported batch of workouts/meals ──
  const runImportAnalysis = async (parsed: ParsedLogs) => {
    setAnalyzingImport(true);
    setImportAnalysis("");
    try {
      const allDates = [...parsed.workouts, ...parsed.meals].map((x) => x.loggedAt).sort();
      const summary = {
        workoutCount: parsed.workouts.length,
        mealCount: parsed.meals.length,
        exercises: Array.from(new Set(parsed.workouts.flatMap((w) => w.exercises.map((e) => e.name)))).slice(0, 25),
        totalCaloriesLogged: parsed.meals.reduce((sum, m) => sum + (m.calories ?? 0), 0),
        totalProteinLogged: Math.round(parsed.meals.reduce((sum, m) => sum + (m.protein ?? 0), 0)),
        dateRange: { from: allDates[0] ?? null, to: allDates[allDates.length - 1] ?? null },
      };
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "analyze_import",
          clientData: summary,
          prompt: `I just imported ${summary.workoutCount} workout session(s) and ${summary.mealCount} meal(s) from a spreadsheet. Summary: ${JSON.stringify(summary)}. Give me a short, friendly analysis of what you notice (training variety, whether nutrition looks balanced for the activity level, any gaps), and 2-3 concrete, actionable suggestions. Keep it concise.`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.result) throw new Error(data.error || "No analysis returned");
      setImportAnalysis(data.result);
    } catch (e: any) {
      toast({ title: t("common.error"), description: e.message, variant: "destructive" });
    } finally {
      setAnalyzingImport(false);
    }
  };

  // ── Excel import: parse, validate, bulk-create, then ask AI to analyze the batch ──
  const handleImportLogsFile = async (file: File) => {
    setImporting(true);
    try {
      const parsed = await parseLogsXlsx(file);
      if (parsed.workouts.length === 0 && parsed.meals.length === 0) {
        toast({
          title: t("common.error"),
          description: t("training.importNoRows", "No data rows found in the Workouts or Meals sheet."),
          variant: "destructive",
        });
        return;
      }
      const errors = validateParsedLogs(parsed);
      if (errors.length > 0) {
        const shown = errors.slice(0, 3);
        const extra = errors.length > 3 ? ` (+${errors.length - 3} more)` : "";
        toast({
          title: t("training.importErrors", "Fix these errors in your file"),
          description: shown.join("\n") + extra,
          variant: "destructive",
        });
        return;
      }

      for (const w of parsed.workouts) {
        await apiFetch("/api/workouts", {
          method: "POST",
          body: JSON.stringify({ title: w.title, notes: w.notes, loggedAt: w.loggedAt, exercises: w.exercises }),
        });
      }
      for (const m of parsed.meals) {
        await apiFetch("/api/food-log", { method: "POST", body: JSON.stringify(m) });
      }

      qc.invalidateQueries({ queryKey: ["workouts"] });
      qc.invalidateQueries({ queryKey: ["food-log"] });
      toast({
        title: t("training.importSuccess", "Import complete!"),
        description: `${parsed.workouts.length} ${t("training.tabTraining")} · ${parsed.meals.length} ${t("training.tabFood")}`,
      });

      await runImportAnalysis(parsed);
    } catch (e: any) {
      toast({ title: t("common.error"), description: e.message, variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  // ── Start Tour ──
  const startTour = useCallback(() => {
    const driverObj = driver({
      showProgress: true,
      steps: [
        {
          element: '#training-header',
          popover: { title: 'Training Page', description: 'Log your workouts and meals, build monthly programmes, and track your progress all in one place.' },
        },
        {
          element: '#tab-training',
          popover: { title: 'Training Tab', description: 'Log new workout sessions and view your full workout history.' },
        },
        {
          element: '#tab-food',
          popover: { title: 'Food Tab', description: 'Track your meals, calories, and macros. Copy a whole day of meals with one click.' },
        },
        {
          element: '#tab-programme',
          popover: { title: 'Programme Builder', description: 'Build a weekly training schedule and repeat it for a full month or any custom period. Export to Excel or bulk-add to your log.' },
        },
        {
          element: '#import-export-card',
          popover: { title: 'Import & Export', description: 'Download your logs as Excel, edit them, and import back to bulk-add workouts and meals.' },
        },
      ],
      onDestroyed: () => { localStorage.setItem('drivejs_training_tour_seen', 'true'); },
    });
    driverRef.current = driverObj;
    driverObj.drive();
  }, []);

  useEffect(() => {
    const seen = localStorage.getItem('drivejs_training_tour_seen');
    if (!seen && !hasSeenTour.current) {
      hasSeenTour.current = true;
      setTimeout(startTour, 800);
    }
  }, [startTour]);

  // ── Copy Workout handler ──
  const handleCopyWorkout = useCallback((log: WorkoutLog) => {
    setWTitle(log.title + " (Copy)");
    setWNotes(log.notes ?? "");
    setWDate(format(new Date(), "yyyy-MM-dd"));
    setExercises(
      log.exercises.length > 0
        ? log.exercises.map((e) => ({
            name: e.name,
            sets: String(e.sets),
            reps: e.reps ?? "",
            duration: e.duration ? String(e.duration) : "",
            rest: e.rest ? String(e.rest) : "",
          }))
        : [emptyEx()]
    );
    toast({ title: "Workout copied to form!", description: "Edit if needed, then click Log Workout." });
    // scroll to form
    document.getElementById('workout-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [toast]);

  // ── Copy Food Day handler ──
  const handleCopyFoodDay = useCallback(async (entries: FoodEntry[]) => {
    const today = new Date().toISOString();
    let count = 0;
    for (const e of entries) {
      try {
        await apiFetch("/api/food-log", {
          method: "POST",
          body: JSON.stringify({
            name: e.name, mealTime: e.mealTime, calories: e.calories,
            protein: e.protein, carbs: e.carbs, fats: e.fats, notes: e.notes, loggedAt: today,
          }),
        });
        count++;
      } catch {}
    }
    qc.invalidateQueries({ queryKey: ["food-log"] });
    toast({ title: `${count} meal${count !== 1 ? 's' : ''} copied to today!` });
  }, [qc, toast]);

  // ── Programme bulk-log handler ──
  const handleBulkLogProgramme = useCallback(async () => {
    const weeks = parseInt(progWeeks) || 4;
    const start = new Date(progStartDate);
    const WEEKDAY_INDEX: Record<Weekday, number> = {
      Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
    };
    setProgBulkLoading(true);
    let count = 0;
    try {
      for (let w = 0; w < weeks; w++) {
        const weekStart = addWeeks(start, w);
        for (const pd of progDays) {
          const sessionDate = addDays(weekStart, WEEKDAY_INDEX[pd.day]);
          const sourceLog = latestLogByTitle.get(pd.workoutName);
          await apiFetch("/api/workouts", {
            method: "POST",
            body: JSON.stringify({
              title: pd.workoutName,
              notes: pd.notes || null,
              loggedAt: sessionDate.toISOString(),
              exercises: (sourceLog?.exercises ?? []).map((e) => ({
                name: e.name, sets: e.sets, reps: e.reps, duration: e.duration, rest: e.rest,
              })),
            }),
          });
          count++;
        }
      }
      qc.invalidateQueries({ queryKey: ["workouts"] });
      toast({ title: `Programme added! ${count} sessions logged across ${weeks} weeks.` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setProgBulkLoading(false);
    }
  }, [progDays, progStartDate, progWeeks, qc, toast, latestLogByTitle]);

  // ── Programme Excel export ──
  const handleExportProgramme = useCallback(async () => {
    const weeks = parseInt(progWeeks) || 4;
    const start = new Date(progStartDate);
    const WEEKDAY_INDEX: Record<Weekday, number> = {
      Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
    };
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.utils.book_new();
      const rows: any[][] = [["Week", "Day", "Date", "Workout", "Notes"]];
      for (let w = 0; w < weeks; w++) {
        const weekStart = addWeeks(start, w);
        for (const pd of progDays) {
          const sessionDate = addDays(weekStart, WEEKDAY_INDEX[pd.day]);
          rows.push([w + 1, pd.day, format(sessionDate, "yyyy-MM-dd"), pd.workoutName, pd.notes]);
        }
      }
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [{ wch: 6 }, { wch: 12 }, { wch: 12 }, { wch: 24 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, ws, "Programme");
      const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
      const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `programme_${format(start, "yyyy-MM-dd")}_${weeks}w.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Programme exported!" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }, [progDays, progStartDate, progWeeks, toast]);

  // ── Meal programme bulk-log handler ──
  const handleBulkLogProgrammeMeals = useCallback(async () => {
    const weeks = parseInt(progWeeks) || 4;
    const start = new Date(progStartDate);
    const WEEKDAY_INDEX: Record<Weekday, number> = {
      Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
    };
    setProgMealBulkLoading(true);
    let count = 0;
    try {
      for (let w = 0; w < weeks; w++) {
        const weekStart = addWeeks(start, w);
        for (const pm of progMeals) {
          const mealDate = addDays(weekStart, WEEKDAY_INDEX[pm.day]);
          const sourceMeal = latestFoodByName.get(pm.mealName);
          await apiFetch("/api/food-log", {
            method: "POST",
            body: JSON.stringify({
              name: pm.mealName,
              mealTime: pm.mealTime || null,
              calories: sourceMeal?.calories ?? null,
              protein: sourceMeal?.protein ?? null,
              carbs: sourceMeal?.carbs ?? null,
              fats: sourceMeal?.fats ?? null,
              notes: pm.notes || null,
              loggedAt: mealDate.toISOString(),
            }),
          });
          count++;
        }
      }
      qc.invalidateQueries({ queryKey: ["food-log"] });
      toast({ title: `Meal plan added! ${count} meals logged across ${weeks} weeks.` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setProgMealBulkLoading(false);
    }
  }, [progMeals, progStartDate, progWeeks, qc, toast, latestFoodByName]);

  // ── Meal programme Excel export ──
  const handleExportProgrammeMeals = useCallback(async () => {
    const weeks = parseInt(progWeeks) || 4;
    const start = new Date(progStartDate);
    const WEEKDAY_INDEX: Record<Weekday, number> = {
      Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
    };
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.utils.book_new();
      const rows: any[][] = [["Week", "Day", "Date", "Meal Time", "Meal", "Notes"]];
      for (let w = 0; w < weeks; w++) {
        const weekStart = addWeeks(start, w);
        for (const pm of progMeals) {
          const mealDate = addDays(weekStart, WEEKDAY_INDEX[pm.day]);
          rows.push([w + 1, pm.day, format(mealDate, "yyyy-MM-dd"), pm.mealTime, pm.mealName, pm.notes]);
        }
      }
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [{ wch: 6 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 24 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, ws, "Meal Plan");
      const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
      const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `meal_plan_${format(start, "yyyy-MM-dd")}_${weeks}w.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Meal plan exported!" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }, [progMeals, progStartDate, progWeeks, toast]);

  // ── Repeat the same meal on all 7 days of the week ──
  const handleFillWeekWithMeal = useCallback(() => {
    const name = weekFillMealName.trim();
    if (!name) return;
    const src = latestFoodByName.get(name);
    setProgMeals((prev) => [
      ...prev,
      ...WEEKDAYS.map((day) => ({
        day,
        mealName: name,
        mealTime: weekFillMealTime || src?.mealTime || "Lunch",
        notes: src?.notes ?? "",
      })),
    ]);
    toast({ title: `"${name}" added to all 7 days` });
    setWeekFillMealName("");
    setWeekFillMealTime("");
  }, [weekFillMealName, weekFillMealTime, latestFoodByName, toast]);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div id="training-header" className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
            <Dumbbell className="w-7 h-7 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("training.title")}</h1>
            <p className="text-muted-foreground mt-0.5">{t("training.subtitle")}</p>
          </div>
        </div>
        <Button variant="outline" className="self-start hidden sm:flex" onClick={startTour}>
          <CircleHelp className="w-4 h-4 mr-2" />
          Start Tour
        </Button>
      </div>

      {/* Excel import / export */}
      <Card id="import-export-card" className="bg-card border-border shadow-premium">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="text-sm font-semibold flex items-center gap-2">
                <Download className="w-4 h-4 text-primary" /> {t("training.importExportTitle", "Import / Export your logs")}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("training.importExportHint", "Export to get a ready-to-edit .xlsx template with the exact format (and an example), fill it in, then import it back to bulk-add workouts & meals — the AI will analyze what you imported.")}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={handleExportLogs} className="gap-1.5">
                <Download className="w-4 h-4" /> {t("training.exportExcel", "Export to Excel")}
              </Button>
              <Button
                variant="outline" size="sm"
                onClick={() => importFileRef.current?.click()}
                disabled={importing}
                className="gap-1.5"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {t("training.importExcel", "Import from Excel")}
              </Button>
              <input
                ref={importFileRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportLogsFile(f);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          {(importAnalysis || analyzingImport) && (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1.5">
              <p className="text-xs font-semibold flex items-center gap-1.5 text-emerald-600">
                <Sparkles className="w-3.5 h-3.5" /> {t("training.importAnalysis", "AI analysis of your import")}
              </p>
              {analyzingImport ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> {t("training.analyzingImport", "Analyzing your imported data...")}
                </div>
              ) : (
                <p className="text-sm whitespace-pre-line">{importAnalysis}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <AIBioRhythmAdjuster />

      <Tabs defaultValue="training">
        <TabsList className="w-full">
          <TabsTrigger id="tab-training" value="training" className="flex-1 flex items-center gap-1.5">
            <Dumbbell className="w-4 h-4" /> {t("training.tabTraining")}
          </TabsTrigger>
          <TabsTrigger id="tab-food" value="food" className="flex-1 flex items-center gap-1.5">
            <Salad className="w-4 h-4" /> {t("training.tabFood")}
          </TabsTrigger>
          <TabsTrigger id="tab-programme" value="programme" className="flex-1 flex items-center gap-1.5">
            <CalendarRange className="w-4 h-4" /> Programme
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
                <p className="text-[11px] text-muted-foreground mt-1">
                  Your AI Coach reads these notes to give more personalized advice.
                </p>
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
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Dumbbell className="w-4 h-4" /> {t("training.workoutHistory")}
              </h3>
              <div className="flex items-center gap-2">
                {selectedWorkoutIds.size > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    className="gap-1.5 h-7 text-xs"
                    disabled={bulkDeleteWorkouts.isPending}
                    onClick={() => bulkDeleteWorkouts.mutate(Array.from(selectedWorkoutIds))}
                  >
                    {bulkDeleteWorkouts.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash className="w-3.5 h-3.5" />}
                    Delete {selectedWorkoutIds.size} selected
                  </Button>
                )}
                <div className="flex items-center rounded-lg border border-border overflow-hidden">
                  <button
                    onClick={() => setHistoryView("list")}
                    title="List view"
                    className={`h-7 w-7 flex items-center justify-center transition-colors ${
                      historyView === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setHistoryView("calendar")}
                    title="Calendar view"
                    className={`h-7 w-7 flex items-center justify-center transition-colors ${
                      historyView === "calendar" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <CalendarDays className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {wLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-secondary/30 animate-pulse" />)}
              </div>
            ) : workoutGroups.length > 0 ? (
              historyView === "list" ? (
                <div className="space-y-2">
                  {workoutGroups.map(({ date, entries }) => (
                    <WorkoutDayCard
                      key={date}
                      date={date}
                      logs={entries}
                      onDelete={(id) => deleteWorkout.mutate(id)}
                      onCopy={handleCopyWorkout}
                      onUpdate={(id, data) => updateWorkout.mutate({ id, data })}
                      selectedIds={selectedWorkoutIds}
                      onToggleSelect={toggleSelectWorkout}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="border border-border rounded-xl bg-secondary/20 p-2 flex justify-center">
                    <CalendarWidget
                      mode="single"
                      selected={selectedHistoryDate}
                      onSelect={setSelectedHistoryDate}
                      modifiers={{ hasWorkout: (d) => workoutDatesSet.has(format(d, "yyyy-MM-dd")) }}
                      modifiersClassNames={{
                        hasWorkout: "font-bold text-primary relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1 after:h-1 after:rounded-full after:bg-primary",
                      }}
                    />
                  </div>
                  {selectedHistoryDate ? (
                    selectedDateLogs.length > 0 ? (
                      <WorkoutDayCard
                        date={selectedDateKey!}
                        logs={selectedDateLogs}
                        onDelete={(id) => deleteWorkout.mutate(id)}
                        onCopy={handleCopyWorkout}
                        onUpdate={(id, data) => updateWorkout.mutate({ id, data })}
                        selectedIds={selectedWorkoutIds}
                        onToggleSelect={toggleSelectWorkout}
                      />
                    ) : (
                      <div className="py-8 text-center border-2 border-dashed border-border rounded-xl">
                        <p className="text-sm text-muted-foreground">No workouts logged on {format(selectedHistoryDate, "MMM d, yyyy")}</p>
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-center text-muted-foreground">Pick a highlighted day to see what you logged.</p>
                  )}
                </div>
              )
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
          {/* Daily targets calculator */}
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-500" /> {t("training.dailyTargetsCalc", "Daily Targets Calculator")}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {t("training.dailyTargetsCalcDesc", "Enter your weight, height & goal to estimate how much to eat each day — not saved to your profile.")}
              </p>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.weightKg", "Weight (kg)")}</label>
                  <Input
                    type="number" min="0" placeholder="e.g. 75"
                    value={tgWeight}
                    onChange={(e) => setTgWeight(e.target.value)}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.heightCm", "Height (cm)")}</label>
                  <Input
                    type="number" min="0" placeholder="e.g. 175"
                    value={tgHeight}
                    onChange={(e) => setTgHeight(e.target.value)}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("training.goal", "Goal")}</label>
                  <Select value={tgGoal} onValueChange={setTgGoal}>
                    <SelectTrigger className="mt-1 bg-secondary border-border">
                      <SelectValue placeholder={t("training.selectGoal", "Select goal")} />
                    </SelectTrigger>
                    <SelectContent>
                      {NUTRITION_GOALS.map((g) => (
                        <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={handleCalcMyTargets} className="gap-1.5">
                  <Calculator className="w-4 h-4" /> {t("training.calculateTargets", "Auto-calculate")}
                </Button>
                <Button
                  variant="outline" size="sm"
                  onClick={handleAiNutritionTip}
                  disabled={aiTipLoading}
                  className="gap-1.5 text-emerald-600 border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10"
                >
                  {aiTipLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {t("training.aiNutritionTip", "AI Suggestion")}
                </Button>
              </div>

              {tgTargets && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg bg-secondary/40 border border-border p-3 text-center">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{t("training.calories")}</p>
                    <p className="text-lg font-semibold mt-0.5">{tgTargets.calories}</p>
                  </div>
                  <div className="rounded-lg bg-secondary/40 border border-border p-3 text-center">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{t("training.protein")}</p>
                    <p className="text-lg font-semibold mt-0.5">{tgTargets.protein}g</p>
                  </div>
                  <div className="rounded-lg bg-secondary/40 border border-border p-3 text-center">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{t("training.carbs")}</p>
                    <p className="text-lg font-semibold mt-0.5">{tgTargets.carbs}g</p>
                  </div>
                  <div className="rounded-lg bg-secondary/40 border border-border p-3 text-center">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{t("training.fats")}</p>
                    <p className="text-lg font-semibold mt-0.5">{tgTargets.fats}g</p>
                  </div>
                </div>
              )}

              {aiTip && (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm whitespace-pre-line">
                  {aiTip}
                </div>
              )}
            </CardContent>
          </Card>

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
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Salad className="w-4 h-4" /> {t("training.foodHistory")}
              </h3>
              <div className="flex items-center gap-2">
                {selectedFoodIds.size > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    className="gap-1.5 h-7 text-xs"
                    disabled={bulkDeleteFood.isPending}
                    onClick={() => bulkDeleteFood.mutate(Array.from(selectedFoodIds))}
                  >
                    {bulkDeleteFood.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash className="w-3.5 h-3.5" />}
                    Delete {selectedFoodIds.size} selected
                  </Button>
                )}
                <div className="flex items-center rounded-lg border border-border overflow-hidden">
                  <button
                    onClick={() => setFoodHistoryView("list")}
                    title="List view"
                    className={`h-7 w-7 flex items-center justify-center transition-colors ${
                      foodHistoryView === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setFoodHistoryView("calendar")}
                    title="Calendar view"
                    className={`h-7 w-7 flex items-center justify-center transition-colors ${
                      foodHistoryView === "calendar" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <CalendarDays className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {fLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-secondary/30 animate-pulse" />)}
              </div>
            ) : foodGroups.length > 0 ? (
              foodHistoryView === "list" ? (
                <div className="space-y-2">
                  {foodGroups.map(({ date, entries }) => (
                    <FoodDayCard
                      key={date}
                      date={date}
                      entries={entries}
                      onDelete={(id) => deleteFood.mutate(id)}
                      onCopyDay={handleCopyFoodDay}
                      onUpdate={(id, data) => updateFood.mutate({ id, data })}
                      selectedIds={selectedFoodIds}
                      onToggleSelect={toggleSelectFood}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="border border-border rounded-xl bg-secondary/20 p-2 flex justify-center">
                    <CalendarWidget
                      mode="single"
                      selected={selectedFoodHistoryDate}
                      onSelect={setSelectedFoodHistoryDate}
                      modifiers={{ hasMeal: (d) => foodDatesSet.has(format(d, "yyyy-MM-dd")) }}
                      modifiersClassNames={{
                        hasMeal: "font-bold text-primary relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1 after:h-1 after:rounded-full after:bg-primary",
                      }}
                    />
                  </div>
                  {selectedFoodHistoryDate ? (
                    selectedFoodDateEntries.length > 0 ? (
                      <FoodDayCard
                        date={selectedFoodDateKey!}
                        entries={selectedFoodDateEntries}
                        onDelete={(id) => deleteFood.mutate(id)}
                        onCopyDay={handleCopyFoodDay}
                        onUpdate={(id, data) => updateFood.mutate({ id, data })}
                        selectedIds={selectedFoodIds}
                        onToggleSelect={toggleSelectFood}
                      />
                    ) : (
                      <div className="py-8 text-center border-2 border-dashed border-border rounded-xl">
                        <p className="text-sm text-muted-foreground">No meals logged on {format(selectedFoodHistoryDate, "MMM d, yyyy")}</p>
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-center text-muted-foreground">Pick a highlighted day to see what you logged.</p>
                  )}
                </div>
              )
            ) : (
              <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
                <Salad className="w-12 h-12 mx-auto text-muted-foreground/20" />
                <p className="text-muted-foreground">{t("training.noMeals")}</p>
                <p className="text-xs text-muted-foreground">{t("training.noMealsHint")}</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Programme tab ── */}
        <TabsContent value="programme" className="mt-4 space-y-4">
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarRange className="w-5 h-5 text-primary" /> Monthly Programme Builder
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Define your weekly training schedule, set a period, then bulk-add all sessions to your log or export to Excel.
              </p>
            </CardHeader>
            <CardContent className="pt-4 space-y-5">

              {/* Period settings */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Start Date
                  </label>
                  <Input
                    type="date"
                    value={progStartDate}
                    onChange={(e) => setProgStartDate(e.target.value)}
                    className="mt-1 bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Number of Weeks</label>
                  <Select value={progWeeks} onValueChange={setProgWeeks}>
                    <SelectTrigger className="mt-1 bg-secondary border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1,2,3,4,6,8,12].map((n) => (
                        <SelectItem key={n} value={String(n)}>{n} week{n > 1 ? 's' : ''}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Weekly schedule */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Weekly Schedule</label>
                  <Button
                    variant="outline" size="sm"
                    onClick={() => {
                      const unused = WEEKDAYS.find(d => !progDays.some(p => p.day === d));
                      const day = unused ?? progDays[progDays.length - 1]?.day ?? WEEKDAYS[0];
                      setProgDays(prev => [...prev, { day, workoutName: unused ? "Rest / Active Recovery" : "", notes: "" }]);
                    }}
                    className="gap-1 h-7 text-xs"
                  >
                    <Plus className="w-3 h-3" /> Add Day
                  </Button>
                </div>
                <div className="space-y-2">
                  {progDays.sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day)).map((pd, i) => {
                    const sourceLog = latestLogByTitle.get(pd.workoutName);
                    return (
                    <div key={i} className="p-3 rounded-lg bg-secondary/30 border border-border space-y-2">
                      <div className="flex items-start gap-2">
                        <Select
                          value={pd.day}
                          onValueChange={(val) => setProgDays(prev => prev.map((d, idx) => idx === i ? { ...d, day: val as Weekday } : d))}
                        >
                          <SelectTrigger className="w-32 shrink-0 bg-secondary border-border text-xs h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {WEEKDAYS.map((d) => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex-1 grid grid-cols-2 gap-2">
                          <Input
                            value={pd.workoutName}
                            onChange={(e) => setProgDays(prev => prev.map((d, idx) => idx === i ? { ...d, workoutName: e.target.value } : d))}
                            placeholder="Workout name (e.g. Push Day)"
                            className="bg-secondary border-border text-sm h-8"
                          />
                          <Input
                            value={pd.notes}
                            onChange={(e) => setProgDays(prev => prev.map((d, idx) => idx === i ? { ...d, notes: e.target.value } : d))}
                            placeholder="Notes (muscles, focus…)"
                            className="bg-secondary border-border text-sm h-8"
                          />
                        </div>
                        <button
                          onClick={() => setProgDays(prev => [...prev, { day: pd.day, workoutName: "", notes: "" }])}
                          title={`Add another workout on ${pd.day}`}
                          className="text-muted-foreground hover:text-primary transition-colors p-1 mt-0.5"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setProgDays(prev => prev.filter((_, idx) => idx !== i))}
                          title="Remove this workout"
                          className="text-muted-foreground hover:text-destructive transition-colors p-1 mt-0.5"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {pastWorkoutTitles.length > 0 && (
                        <div className="flex items-center gap-2 sm:pl-[8.5rem]">
                          <Select
                            value=""
                            onValueChange={(title) => {
                              const src = latestLogByTitle.get(title);
                              setProgDays(prev => prev.map((d, idx) => idx === i ? {
                                ...d,
                                workoutName: title,
                                notes: src?.notes ?? d.notes,
                              } : d));
                            }}
                          >
                            <SelectTrigger className="w-52 bg-secondary/60 border-border text-xs h-7">
                              <SelectValue placeholder="Or choose from your logs…" />
                            </SelectTrigger>
                            <SelectContent>
                              {pastWorkoutTitles.map((title) => {
                                const log = latestLogByTitle.get(title);
                                return (
                                  <SelectItem key={title} value={title}>
                                    {title}{log && log.exercises.length > 0 ? ` (${log.exercises.length} ex.)` : ""}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          {sourceLog && sourceLog.exercises.length > 0 && (
                            <span className="text-[11px] text-muted-foreground">
                              Will reuse {sourceLog.exercises.length} exercise{sourceLog.exercises.length !== 1 ? "s" : ""} from your log
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>

              {/* Preview */}
              {progDays.length > 0 && (
                <div className="rounded-lg border border-border/60 bg-secondary/20 p-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Preview — Week 1</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {WEEKDAYS
                      .filter((day) => progDays.some((pd) => pd.day === day))
                      .map((day) => {
                        const WEEKDAY_INDEX: Record<Weekday, number> = {
                          Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
                        };
                        const d = addDays(new Date(progStartDate), WEEKDAY_INDEX[day]);
                        const dayWorkouts = progDays.filter((pd) => pd.day === day);
                        return (
                          <div key={day} className="p-2 rounded-lg bg-primary/8 border border-primary/15 text-xs">
                            <p className="font-semibold text-primary">{day}</p>
                            <p className="text-[11px] text-muted-foreground">{format(d, "MMM d")}</p>
                            {dayWorkouts.map((pd, j) => (
                              <p key={j} className="font-medium mt-0.5 truncate">{pd.workoutName || "—"}</p>
                            ))}
                          </div>
                        );
                      })}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Total sessions: <span className="font-semibold text-foreground">{progDays.length * (parseInt(progWeeks) || 4)}</span> over {progWeeks} weeks
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  onClick={handleBulkLogProgramme}
                  disabled={progDays.length === 0 || progBulkLoading}
                  className="gap-1.5"
                >
                  {progBulkLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarRange className="w-4 h-4" />}
                  Add to My Training Log
                </Button>
                <Button
                  variant="outline"
                  onClick={handleExportProgramme}
                  disabled={progDays.length === 0}
                  className="gap-1.5"
                >
                  <Download className="w-4 h-4" /> Export to Excel
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Meal Plan builder — same pattern as the workout programme above, reuses the period settings */}
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Salad className="w-5 h-5 text-green-500" /> Monthly Meal Plan
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Define your weekly meal schedule for the same period ({format(new Date(progStartDate), "MMM d")}, {progWeeks} week{progWeeks !== "1" ? "s" : ""}), then bulk-add to your food log or export to Excel.
              </p>
            </CardHeader>
            <CardContent className="pt-4 space-y-5">

              {/* Weekly meal schedule */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Weekly Meal Schedule</label>
                  <Button
                    variant="outline" size="sm"
                    onClick={() => {
                      const unused = WEEKDAYS.find(d => !progMeals.some(p => p.day === d));
                      const day = unused ?? progMeals[progMeals.length - 1]?.day ?? WEEKDAYS[0];
                      setProgMeals(prev => [...prev, { day, mealName: "", mealTime: "Lunch", notes: "" }]);
                    }}
                    className="gap-1 h-7 text-xs"
                  >
                    <Plus className="w-3 h-3" /> Add Meal
                  </Button>
                </div>

                {/* Repeat the same food every day of the week */}
                <div className="flex flex-wrap items-end gap-2 p-3 mb-3 rounded-lg border border-dashed border-green-500/30 bg-green-500/5">
                  <div className="flex-1 min-w-[180px]">
                    <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Same food every day</label>
                    <Select
                      value={weekFillMealName}
                      onValueChange={(name) => {
                        const src = latestFoodByName.get(name);
                        setWeekFillMealName(name);
                        setWeekFillMealTime(src?.mealTime ?? weekFillMealTime);
                      }}
                    >
                      <SelectTrigger className="mt-1 h-8 text-sm bg-secondary border-border">
                        <SelectValue placeholder={pastMealNames.length > 0 ? "Pick a meal from your food log…" : "Log a meal in the Food tab first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {pastMealNames.map((name) => {
                          const meal = latestFoodByName.get(name);
                          return (
                            <SelectItem key={name} value={name}>
                              {name}{meal?.calories != null ? ` (${meal.calories} kcal)` : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-36">
                    <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Meal time</label>
                    <Input
                      value={weekFillMealTime}
                      onChange={(e) => setWeekFillMealTime(e.target.value)}
                      placeholder="e.g. Lunch"
                      className="mt-1 h-8 text-sm bg-secondary border-border"
                    />
                  </div>
                  <Button
                    size="sm"
                    className="h-8 gap-1.5 bg-green-600 hover:bg-green-600/90"
                    disabled={!weekFillMealName.trim()}
                    onClick={handleFillWeekWithMeal}
                  >
                    <CalendarDays className="w-3.5 h-3.5" /> Apply to All 7 Days
                  </Button>
                </div>

                <div className="space-y-2">
                  {progMeals.sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day)).map((pm, i) => {
                    const sourceMeal = latestFoodByName.get(pm.mealName);
                    return (
                    <div key={i} className="p-3 rounded-lg bg-secondary/30 border border-border space-y-2">
                      <div className="flex items-start gap-2">
                        <Select
                          value={pm.day}
                          onValueChange={(val) => setProgMeals(prev => prev.map((d, idx) => idx === i ? { ...d, day: val as Weekday } : d))}
                        >
                          <SelectTrigger className="w-32 shrink-0 bg-secondary border-border text-xs h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {WEEKDAYS.map((d) => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex-1 grid grid-cols-2 gap-2">
                          <Input
                            value={pm.mealName}
                            onChange={(e) => setProgMeals(prev => prev.map((d, idx) => idx === i ? { ...d, mealName: e.target.value } : d))}
                            placeholder="Meal (e.g. Grilled Chicken & Rice)"
                            className="bg-secondary border-border text-sm h-8"
                          />
                          <Input
                            value={pm.mealTime}
                            onChange={(e) => setProgMeals(prev => prev.map((d, idx) => idx === i ? { ...d, mealTime: e.target.value } : d))}
                            placeholder="Meal time (e.g. Lunch)"
                            className="bg-secondary border-border text-sm h-8"
                          />
                        </div>
                        <button
                          onClick={() => setProgMeals(prev => [...prev, { day: pm.day, mealName: "", mealTime: "Lunch", notes: "" }])}
                          title={`Add another meal on ${pm.day}`}
                          className="text-muted-foreground hover:text-primary transition-colors p-1 mt-0.5"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setProgMeals(prev => prev.filter((_, idx) => idx !== i))}
                          title="Remove this meal"
                          className="text-muted-foreground hover:text-destructive transition-colors p-1 mt-0.5"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {pastMealNames.length > 0 && (
                        <div className="flex items-center gap-2 sm:pl-[8.5rem]">
                          <Select
                            value=""
                            onValueChange={(name) => {
                              const src = latestFoodByName.get(name);
                              setProgMeals(prev => prev.map((d, idx) => idx === i ? {
                                ...d,
                                mealName: name,
                                mealTime: src?.mealTime ?? d.mealTime,
                                notes: src?.notes ?? d.notes,
                              } : d));
                            }}
                          >
                            <SelectTrigger className="w-52 bg-secondary/60 border-border text-xs h-7">
                              <SelectValue placeholder="Or choose from your food log…" />
                            </SelectTrigger>
                            <SelectContent>
                              {pastMealNames.map((name) => {
                                const meal = latestFoodByName.get(name);
                                return (
                                  <SelectItem key={name} value={name}>
                                    {name}{meal?.calories != null ? ` (${meal.calories} kcal)` : ""}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          {sourceMeal && sourceMeal.calories != null && (
                            <span className="text-[11px] text-muted-foreground">
                              Will reuse {sourceMeal.calories} kcal from your log
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>

              {/* Preview */}
              {progMeals.length > 0 && (
                <div className="rounded-lg border border-border/60 bg-secondary/20 p-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Preview — Week 1</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {WEEKDAYS
                      .filter((day) => progMeals.some((pm) => pm.day === day))
                      .map((day) => {
                        const WEEKDAY_INDEX: Record<Weekday, number> = {
                          Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
                        };
                        const d = addDays(new Date(progStartDate), WEEKDAY_INDEX[day]);
                        const dayMeals = progMeals.filter((pm) => pm.day === day);
                        return (
                          <div key={day} className="p-2 rounded-lg bg-green-500/8 border border-green-500/15 text-xs">
                            <p className="font-semibold text-green-500">{day}</p>
                            <p className="text-[11px] text-muted-foreground">{format(d, "MMM d")}</p>
                            {dayMeals.map((pm, j) => (
                              <p key={j} className="font-medium mt-0.5 truncate">{pm.mealName || "—"}</p>
                            ))}
                          </div>
                        );
                      })}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Total meals: <span className="font-semibold text-foreground">{progMeals.length * (parseInt(progWeeks) || 4)}</span> over {progWeeks} weeks
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  onClick={handleBulkLogProgrammeMeals}
                  disabled={progMeals.length === 0 || progMealBulkLoading}
                  className="gap-1.5"
                >
                  {progMealBulkLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Salad className="w-4 h-4" />}
                  Add to My Food Log
                </Button>
                <Button
                  variant="outline"
                  onClick={handleExportProgrammeMeals}
                  disabled={progMeals.length === 0}
                  className="gap-1.5"
                >
                  <Download className="w-4 h-4" /> Export to Excel
                </Button>
              </div>
            </CardContent>
          </Card>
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
