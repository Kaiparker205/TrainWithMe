"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  Loader2, ArrowLeft, Send, Activity, Utensils, MessageSquare,
  TrendingUp, Calendar, Dumbbell, CheckCircle2, Settings,
  Plus, Trash2, ChevronLeft, Pencil, Download, Upload,
  ImageIcon, Video, Mic, MicOff, X, Calculator,
} from "lucide-react";
import { AudioMessage, RecordingWave } from "@/components/chat/AudioMessage";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { AIClientAnalysis } from "@/components/coach/AIClientAnalysis";
import { AICoachDraft } from "@/components/coach/AICoachDraft";
import { Sparkles as SparklesIcon } from "lucide-react";
import { NUTRITION_GOALS, calcNutritionTargets } from "@/lib/nutrition";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ClientDetails {
  coachClient: {
    id: string; status: string; createdAt: string;
    client: {
      email: string;
      profile?: { name: string; avatarUrl: string; fitnessLevel: string; location: string };
      progress?: any[];
      workoutLogs?: any[];
      foodEntries?: any[];
    };
    plan?: { title: string; description: string; exercises: any[] };
    nutritionPlan?: { title: string; description: string; meals: any[] };
  };
}
interface Message { id: string; senderId: string; receiverId: string; content: string; createdAt: string }
interface Plan { id: string; title: string; description: string | null }

interface ExerciseRow { id?: string; name: string; sets: string; reps: string; rest: string; dayOfWeek: string }
interface MealRow     { id?: string; name: string; mealTime: string; calories: string; protein: string; carbs: string; fats: string; ingredients: string }

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

const blankEx   = (): ExerciseRow => ({ name:"", sets:"", reps:"", rest:"", dayOfWeek:"" });
const blankMeal = (): MealRow     => ({ name:"", mealTime:"", calories:"", protein:"", carbs:"", fats:"", ingredients:"" });

const TRAINING_SPLITS = [
  { value: "auto",          label: "Let AI decide",        prompt: "whichever split best fits this client" },
  { value: "push_pull_legs", label: "Push / Pull / Legs",  prompt: "a Push/Pull/Legs (PPL) split" },
  { value: "upper_lower",   label: "Upper / Lower",        prompt: "an Upper/Lower body split" },
  { value: "full_body",     label: "Full Body",            prompt: "a Full Body routine trained multiple days a week" },
  { value: "bro_split",     label: "Bro Split (1 muscle/day)", prompt: "a classic Bro Split (one major muscle group per day)" },
  { value: "arnold_split",  label: "Arnold Split",         prompt: "an Arnold Split (chest/back, shoulders/arms, legs)" },
];

// ─── API ──────────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    if (res.status === 204) return undefined as T;
    const e = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(e.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ─── Chat media helpers ──────────────────────────────────────────────────────

type MediaContent = { type: "image" | "audio" | "video"; url: string; text?: string };

function parseContent(raw: string): { media: MediaContent | null; text: string } {
  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as MediaContent;
      if (parsed.type && parsed.url) return { media: parsed, text: parsed.text ?? "" };
    } catch {}
  }
  return { media: null, text: raw };
}

async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const fd = new FormData();
  const f = file instanceof File ? file : new File([file], filename ?? "recording.webm", { type: file.type });
  fd.append("file", f);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.url as string;
}

// ─── Chat bubble component ───────────────────────────────────────────────────

function ChatBubble({ msg, mine }: { msg: { id: string; senderId: string; content: string; createdAt: string }; mine: boolean }) {
  const { media, text } = parseContent(msg.content);

  return (
    <div className={`flex flex-col max-w-[85%] sm:max-w-[80%] ${mine ? "ml-auto items-end" : "mr-auto items-start"}`}>
      <div className={`text-sm rounded-2xl overflow-hidden ${mine ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-card border border-border shadow-sm rounded-bl-sm"}`}>
        {media?.type === "image" && (
          <a href={media.url} target="_blank" rel="noreferrer">
            <img src={media.url} alt="photo" className="max-w-full max-h-56 object-cover" />
          </a>
        )}
        {media?.type === "audio" && (
          <AudioMessage url={media.url} isMe={mine} messageId={msg.id} />
        )}
        {media?.type === "video" && (
          <video src={media.url} controls className="max-w-full max-h-48" />
        )}
        {(text || !media) && <div className="px-3 py-2">{text || msg.content}</div>}
      </div>
      <span className="text-[10px] text-muted-foreground mt-1 mx-1">{format(new Date(msg.createdAt), "HH:mm")}</span>
    </div>
  );
}

// ─── Excel helpers (SheetJS) ─────────────────────────────────────────────────

const DAY_NAMES   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MEAL_TIME_VALUES = ["Breakfast","Morning Snack","Lunch","Afternoon Snack","Dinner","Evening Snack"];

// ── Schema reference data ──────────────────────────────────────────────────

const TRAINING_SCHEMA = [
  ["Training Plan — Column Reference", "", "", ""],
  ["", "", "", ""],
  ["Column", "Required", "Type", "Accepted Values / Notes"],
  ["Exercise Name", "YES", "Text",   "Name of the exercise (e.g. Squat, Bench Press)"],
  ["Sets",          "YES", "Number", "Positive whole number (e.g. 3)"],
  ["Reps",          "No",  "Text",   "Number or range (e.g. 8  or  8-12)"],
  ["Rest (sec)",    "No",  "Number", "Rest time in seconds (e.g. 60)"],
  ["Day",           "No",  "Text",   DAY_NAMES.join(", ")],
  ["", "", "", ""],
  ["Info Sheet — Column Reference", "", "", ""],
  ["", "", "", ""],
  ["Field",       "Required", "Notes", ""],
  ["Plan Type",   "YES (auto)", "Must be exactly: Training Plan", ""],
  ["Title",       "YES",        "Name of the plan", ""],
  ["Description", "No",         "Optional description", ""],
];

const NUTRITION_SCHEMA = [
  ["Nutrition Plan — Column Reference", "", "", "", "", "", ""],
  ["", "", "", "", "", "", ""],
  ["Column",       "Required", "Type",   "Accepted Values / Notes", "", "", ""],
  ["Meal Name",    "YES", "Text",   "Name of the meal (e.g. Breakfast, Post-Workout)", "", "", ""],
  ["Meal Time",    "No",  "Text",   MEAL_TIME_VALUES.join(", "), "", "", ""],
  ["Calories",     "No",  "Number", "Total calories (e.g. 400)", "", "", ""],
  ["Protein (g)",  "No",  "Number", "Grams of protein (e.g. 35)", "", "", ""],
  ["Carbs (g)",    "No",  "Number", "Grams of carbohydrates (e.g. 50)", "", "", ""],
  ["Fats (g)",     "No",  "Number", "Grams of fats (e.g. 12)", "", "", ""],
  ["Ingredients",  "No",  "Text",   "Free text — comma-separated list is fine", "", "", ""],
  ["", "", "", "", "", "", ""],
  ["Info Sheet — Column Reference", "", "", "", "", "", ""],
  ["", "", "", "", "", "", ""],
  ["Field",       "Required", "Notes", "", "", "", ""],
  ["Plan Type",   "YES (auto)", "Must be exactly: Nutrition Plan", "", "", "", ""],
  ["Title",       "YES",        "Name of the plan", "", "", "", ""],
  ["Description", "No",         "Optional description", "", "", "", ""],
];

// ── Build ──────────────────────────────────────────────────────────────────

async function buildTrainingXlsx(title: string, description: string, exercises: any[]): Promise<Blob> {
  const XLSX = await import("xlsx");
  const wb   = XLSX.utils.book_new();

  // Sheet 1 — Info
  const info = XLSX.utils.aoa_to_sheet([
    ["Plan Type",    "Training Plan"],
    ["Title",        title],
    ["Description",  description ?? ""],
  ]);
  info["!cols"] = [{ wch: 14 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(wb, info, "Info");

  // Sheet 2 — Exercises
  const exRows = [
    ["Exercise Name", "Sets", "Reps", "Rest (sec)", "Day"],
    ...exercises.map(e => [
      e.name, e.sets, e.reps ?? "", e.rest ?? "",
      e.dayOfWeek != null ? DAY_NAMES[e.dayOfWeek] : "",
    ]),
  ];
  const exWs = XLSX.utils.aoa_to_sheet(exRows);
  exWs["!cols"] = [{ wch: 30 }, { wch: 8 }, { wch: 10 }, { wch: 12 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, exWs, "Exercises");

  // Sheet 3 — Schema (read-only reference)
  const schemaWs = XLSX.utils.aoa_to_sheet(TRAINING_SCHEMA);
  schemaWs["!cols"] = [{ wch: 16 }, { wch: 12 }, { wch: 10 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, schemaWs, "Schema (Read Only)");

  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

async function buildNutritionXlsx(title: string, description: string, meals: any[]): Promise<Blob> {
  const XLSX = await import("xlsx");
  const wb   = XLSX.utils.book_new();

  // Sheet 1 — Info
  const info = XLSX.utils.aoa_to_sheet([
    ["Plan Type",   "Nutrition Plan"],
    ["Title",       title],
    ["Description", description ?? ""],
  ]);
  info["!cols"] = [{ wch: 14 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(wb, info, "Info");

  // Sheet 2 — Meals
  const mealRows = [
    ["Meal Name", "Meal Time", "Calories", "Protein (g)", "Carbs (g)", "Fats (g)", "Ingredients"],
    ...meals.map(m => [
      m.name, m.mealTime ?? "", m.calories ?? "", m.protein ?? "",
      m.carbs ?? "", m.fats ?? "", m.ingredients ?? "",
    ]),
  ];
  const mealWs = XLSX.utils.aoa_to_sheet(mealRows);
  mealWs["!cols"] = [{ wch: 22 }, { wch: 18 }, { wch: 10 }, { wch: 13 }, { wch: 11 }, { wch: 10 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, mealWs, "Meals");

  // Sheet 3 — Schema (read-only reference)
  const schemaWs = XLSX.utils.aoa_to_sheet(NUTRITION_SCHEMA);
  schemaWs["!cols"] = [{ wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, schemaWs, "Schema (Read Only)");

  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

// ── Parse & validate ───────────────────────────────────────────────────────

interface ParsedXlsx { planType: string; title: string; description: string; rows: any[][] }

async function parseXlsx(file: File): Promise<ParsedXlsx> {
  const XLSX = await import("xlsx");
  const buf  = await file.arrayBuffer();
  const wb   = XLSX.read(buf, { type: "array" });

  const infoWs = wb.Sheets["Info"];
  if (!infoWs) throw new Error('Missing "Info" sheet. Use a file exported from this app.');

  const infoData: any[][] = XLSX.utils.sheet_to_json(infoWs, { header: 1 });
  const planType    = String(infoData[0]?.[1] ?? "").trim();
  const title       = String(infoData[1]?.[1] ?? "").trim();
  const description = String(infoData[2]?.[1] ?? "").trim();

  // Find the data sheet (Exercises or Meals) — ignore Schema sheet
  const dataSheetName = wb.SheetNames.find(n => n === "Exercises" || n === "Meals");
  if (!dataSheetName) throw new Error('Missing "Exercises" or "Meals" sheet. Use a file exported from this app.');

  const dataWs  = wb.Sheets[dataSheetName];
  const allRows: any[][] = XLSX.utils.sheet_to_json(dataWs, { header: 1, defval: "" });
  const rows    = allRows.slice(1).filter((r: any[]) => String(r[0] ?? "").trim() !== "");

  return { planType, title, description, rows };
}

function validateTrainingRows(rows: any[][]): string[] {
  const errors: string[] = [];
  rows.forEach((r, i) => {
    const rowNum = i + 2; // +1 for header, +1 for 1-based
    const name = String(r[0] ?? "").trim();
    const sets = r[1];
    const day  = String(r[4] ?? "").trim();

    if (!name)                          errors.push(`Row ${rowNum}: Exercise Name is required.`);
    if (!sets && sets !== 0)            errors.push(`Row ${rowNum}: Sets is required.`);
    else if (isNaN(Number(sets)) || Number(sets) < 1) errors.push(`Row ${rowNum}: Sets must be a positive number (got "${sets}").`);
    if (r[3] !== "" && isNaN(Number(r[3]))) errors.push(`Row ${rowNum}: Rest must be a number in seconds (got "${r[3]}").`);
    if (day && !DAY_NAMES.includes(day)) errors.push(`Row ${rowNum}: Day "${day}" is not valid. Use: ${DAY_NAMES.join(", ")}.`);
  });
  return errors;
}

function validateNutritionRows(rows: any[][]): string[] {
  const errors: string[] = [];
  rows.forEach((r, i) => {
    const rowNum  = i + 2;
    const name     = String(r[0] ?? "").trim();
    const mealTime = String(r[1] ?? "").trim();
    const numFields = [
      { val: r[2], label: "Calories" },
      { val: r[3], label: "Protein (g)" },
      { val: r[4], label: "Carbs (g)" },
      { val: r[5], label: "Fats (g)" },
    ];

    if (!name) errors.push(`Row ${rowNum}: Meal Name is required.`);
    if (mealTime && !MEAL_TIME_VALUES.includes(mealTime))
      errors.push(`Row ${rowNum}: Meal Time "${mealTime}" is not valid. Use: ${MEAL_TIME_VALUES.join(", ")}.`);
    numFields.forEach(({ val, label }) => {
      if (val !== "" && isNaN(Number(val)))
        errors.push(`Row ${rowNum}: ${label} must be a number (got "${val}").`);
      if (val !== "" && Number(val) < 0)
        errors.push(`Row ${rowNum}: ${label} cannot be negative.`);
    });
  });
  return errors;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type PlanView = "list" | "create" | "edit";

export default function ClientDashboardPage() {
  const { t } = useTranslation();
  const params   = useParams();
  const router   = useRouter();
  const { options: mealTimeOptions } = useCodeOptions("MEAL_TIME");
  const qc       = useQueryClient();
  const clientId = params.clientId as string;

  const [newMessage, setNewMessage] = useState("");
  const scrollRef            = useRef<HTMLDivElement>(null);
  const trainFileRef         = useRef<HTMLInputElement>(null);
  const dietFileRef          = useRef<HTMLInputElement>(null);

  // Chat media state
  const [mediaPreview,   setMediaPreview]   = useState<{ file: File; objectUrl: string; mediaType: "image" | "video" } | null>(null);
  const [isRecording,    setIsRecording]    = useState(false);
  const [recordSecs,     setRecordSecs]     = useState(0);
  const [isSendingMedia, setIsSendingMedia] = useState(false);
  const mediaRecorderRef   = useRef<MediaRecorder | null>(null);
  const audioChunksRef     = useRef<Blob[]>([]);
  const audioMimeRef       = useRef<string>("");
  const analyserRef        = useRef<AnalyserNode | null>(null);
  const audioCtxRef        = useRef<AudioContext | null>(null);
  const recordTimerRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const photoInputRef      = useRef<HTMLInputElement>(null);
  const videoInputRef      = useRef<HTMLInputElement>(null);

  // ── Dialog open state ──
  const [trainOpen,  setTrainOpen]  = useState(false);
  const [dietOpen,   setDietOpen]   = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  // ── Which view is active inside each dialog ──
  const [trainView, setTrainView] = useState<PlanView>("list");
  const [dietView,  setDietView]  = useState<PlanView>("list");

  // ── Assign selection ──
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [selectedDietId, setSelectedDietId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // ── Training plan form (create / edit) ──
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planTitle,     setPlanTitle]     = useState("");
  const [planDesc,      setPlanDesc]      = useState("");
  const [exercises,     setExercises]     = useState<ExerciseRow[]>([blankEx()]);
  const [removedExIds,  setRemovedExIds]  = useState<string[]>([]);

  // ── Nutrition plan form (create / edit) ──
  const [editingDietId, setEditingDietId] = useState<string | null>(null);
  const [dietTitle,     setDietTitle]     = useState("");
  const [dietDesc,      setDietDesc]      = useState("");
  const [dietGoal,      setDietGoal]      = useState("");
  const [dietWeight,    setDietWeight]    = useState("");
  const [dietHeight,    setDietHeight]    = useState("");
  const [dietCals,      setDietCals]      = useState("");
  const [dietProtein,   setDietProtein]   = useState("");
  const [dietCarbs,     setDietCarbs]     = useState("");
  const [dietFats,      setDietFats]      = useState("");
  const [meals,         setMeals]         = useState<MealRow[]>([blankMeal()]);
  const [removedMealIds, setRemovedMealIds] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [aiSplit, setAiSplit] = useState(TRAINING_SPLITS[0].value);

  // ─── Queries ──────────────────────────────────────────────────────────────

  const { data: myProfile, isLoading: profileLoading } = useQuery<any>({
    queryKey: ["my-profile"],
    queryFn: () => apiFetch("/api/profile"),
  });
  const coachId = myProfile?.userId;

  const { data: clientDetails, isLoading: clientLoading } = useQuery<ClientDetails>({
    queryKey: ["coach-client-details", coachId, clientId],
    queryFn: () => apiFetch(`/api/coaches/${coachId}/clients/${clientId}`),
    enabled: !!coachId && !!clientId,
  });

  const { data: trainingPlans, refetch: refetchTraining } = useQuery<Plan[]>({
    queryKey: ["coach-plans"],
    queryFn: () => apiFetch("/api/coach/plans"),
    enabled: trainOpen,
  });

  const { data: nutritionPlans, refetch: refetchNutrition } = useQuery<Plan[]>({
    queryKey: ["coach-nutrition-plans"],
    queryFn: () => apiFetch("/api/nutrition/plans"),
    enabled: dietOpen,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["coach-client-messages", coachId, clientId],
    queryFn: () => apiFetch(`/api/coaches/${coachId}/clients/${clientId}/messages`),
    enabled: !!coachId && !!clientId,
    refetchInterval: 5000,
  });

  // ─── Mutations ────────────────────────────────────────────────────────────

  const updateClient = useMutation({
    mutationFn: (data: { planId?: string; nutritionPlanId?: string; status?: string }) =>
      apiFetch(`/api/coaches/${coachId}/clients/${clientId}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coach-client-details", coachId, clientId] });
      qc.invalidateQueries({ queryKey: ["coach-clients", coachId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendMessage = useMutation({
    mutationFn: (content: string) =>
      apiFetch(`/api/coaches/${coachId}/clients/${clientId}/messages`, {
        method: "POST", body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      setNewMessage("");
      qc.invalidateQueries({ queryKey: ["coach-client-messages", coachId, clientId] });
      setTimeout(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, 50);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  // Cleanup timer on unmount
  useEffect(() => () => { if (recordTimerRef.current) clearInterval(recordTimerRef.current); }, []);

  const handleSendMedia = async () => {
    if (!mediaPreview) return;
    setIsSendingMedia(true);
    try {
      const url = await uploadFile(mediaPreview.file);
      sendMessage.mutate(JSON.stringify({ type: mediaPreview.mediaType, url }));
      URL.revokeObjectURL(mediaPreview.objectUrl);
      setMediaPreview(null);
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setIsSendingMedia(false);
    }
  };

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Wire up AnalyserNode for live waveform
      const audioCtx = new AudioContext();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      audioCtx.createMediaStreamSource(stream).connect(analyser);
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const preferredTypes = [
        "audio/webm;codecs=opus", "audio/webm",
        "audio/ogg;codecs=opus",  "audio/ogg",
        "audio/mp4",
      ];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioMimeRef.current = recorder.mimeType || mimeType || "audio/webm";
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = audioMimeRef.current;
        const ext  = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(audioChunksRef.current, { type: mime });
        setIsSendingMedia(true);
        try {
          const url = await uploadFile(blob, `voice.${ext}`);
          sendMessage.mutate(JSON.stringify({ type: "audio", url }));
        } catch (e: any) {
          toast.error(e.message ?? "Upload failed");
        } finally {
          setIsSendingMedia(false);
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordSecs(0);
      recordTimerRef.current = setInterval(() => setRecordSecs((s) => s + 1), 1000);
    } catch {
      toast.error("Microphone access denied.");
    }
  }, [sendMessage]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
    if (recordTimerRef.current) { clearInterval(recordTimerRef.current); recordTimerRef.current = null; }
    setIsRecording(false);
    setRecordSecs(0);
  }, []);

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const resetTrainForm = () => {
    setEditingPlanId(null); setPlanTitle(""); setPlanDesc("");
    setExercises([blankEx()]); setRemovedExIds([]);
  };
  const resetDietForm = () => {
    setEditingDietId(null); setDietTitle(""); setDietDesc(""); setDietGoal("");
    setDietWeight(""); setDietHeight("");
    setDietCals(""); setDietProtein(""); setDietCarbs(""); setDietFats("");
    setMeals([blankMeal()]); setRemovedMealIds([]);
  };

  const handleCalcTargets = () => {
    const weightKg = Number(dietWeight);
    const heightCm = Number(dietHeight);
    if (!weightKg || !heightCm) return toast.error("Enter the client's weight and height first.");
    const { calories, protein, carbs, fats } = calcNutritionTargets(weightKg, heightCm, dietGoal || "maintain");
    setDietCals(String(calories));
    setDietProtein(String(protein));
    setDietCarbs(String(carbs));
    setDietFats(String(fats));
    toast.success("Targets calculated from weight, height & goal — adjust if needed.");
  };

  const openEditPlan = async (plan: Plan) => {
    setEditingPlanId(plan.id);
    setPlanTitle(plan.title);
    setPlanDesc(plan.description ?? "");
    setRemovedExIds([]);
    const exs: any[] = await apiFetch(`/api/coach/plans/${plan.id}/exercises`);
    setExercises(exs.map(e => ({
      id: e.id, name: e.name, sets: String(e.sets),
      reps: e.reps ?? "", rest: e.rest != null ? String(e.rest) : "",
      dayOfWeek: e.dayOfWeek != null ? String(e.dayOfWeek) : "",
    })));
    setTrainView("edit");
  };

  const openEditDiet = async (plan: Plan) => {
    setEditingDietId(plan.id);
    setDietTitle(plan.title);
    setDietDesc(plan.description ?? "");
    setRemovedMealIds([]);
    const mls: any[] = await apiFetch(`/api/nutrition/plans/${plan.id}/meals`);
    setMeals(mls.map(m => ({
      id: m.id, name: m.name, mealTime: m.mealTime ?? "",
      calories: m.calories != null ? String(m.calories) : "",
      protein: m.protein != null ? String(m.protein) : "",
      carbs: m.carbs != null ? String(m.carbs) : "",
      fats: m.fats != null ? String(m.fats) : "",
      ingredients: m.ingredients ?? "",
    })));
    setDietView("edit");
  };

  const deleteExerciseRow = (i: number) => {
    const ex = exercises[i];
    if (ex.id) setRemovedExIds(prev => [...prev, ex.id!]);
    setExercises(prev => prev.filter((_, idx) => idx !== i));
  };
  const deleteMealRow = (i: number) => {
    const m = meals[i];
    if (m.id) setRemovedMealIds(prev => [...prev, m.id!]);
    setMeals(prev => prev.filter((_, idx) => idx !== i));
  };

  const upEx  = (i: number, f: keyof ExerciseRow, v: string) =>
    setExercises(p => p.map((e, idx) => idx === i ? { ...e, [f]: v } : e));
  const upMeal = (i: number, f: keyof MealRow, v: string) =>
    setMeals(p => p.map((m, idx) => idx === i ? { ...m, [f]: v } : m));

  // ─── Save handlers ────────────────────────────────────────────────────────

  const handleAssignPlan = () => {
    if (!selectedPlanId) return;
    updateClient.mutate({ planId: selectedPlanId }, {
      onSuccess: () => { toast.success("Training plan assigned!"); setTrainOpen(false); setSelectedPlanId(""); },
    });
  };

  const handleAssignDiet = () => {
    if (!selectedDietId) return;
    updateClient.mutate({ nutritionPlanId: selectedDietId }, {
      onSuccess: () => { toast.success("Nutrition plan assigned!"); setDietOpen(false); setSelectedDietId(""); },
    });
  };

  const handleUpdateStatus = () => {
    if (!selectedStatus) return;
    updateClient.mutate({ status: selectedStatus }, {
      onSuccess: () => { toast.success("Status updated!"); setManageOpen(false); },
    });
  };

  const handleExportPlan = async (plan: Plan, type: "training" | "diet") => {
    try {
      let blob: Blob;
      if (type === "training") {
        const exercises: any[] = await apiFetch(`/api/coach/plans/${plan.id}/exercises`);
        blob = await buildTrainingXlsx(plan.title, plan.description ?? "", exercises);
      } else {
        const meals: any[] = await apiFetch(`/api/nutrition/plans/${plan.id}/meals`);
        blob = await buildNutritionXlsx(plan.title, plan.description ?? "", meals);
      }
      const url = URL.createObjectURL(blob);
      const a   = document.createElement("a");
      a.href     = url;
      a.download = `${plan.title.replace(/\s+/g, "_")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      toast.error("Export failed: " + e.message);
    }
  };

  const handleImportFile = async (file: File, type: "training" | "diet") => {
    try {
      const { planType, title, description, rows } = await parseXlsx(file);

      // ── Schema validation ──────────────────────────────────────────────

      const expectedType = type === "training" ? "Training Plan" : "Nutrition Plan";
      if (planType !== expectedType) {
        toast.error(`Wrong file type. Expected "${expectedType}" but got "${planType || "unknown"}". Check the Info sheet.`);
        return;
      }
      if (!title) {
        toast.error('Title is missing. Fill in the "Title" row on the Info sheet.');
        return;
      }
      if (rows.length === 0) {
        toast.error(`No data rows found. Add at least one ${type === "training" ? "exercise" : "meal"} to the ${type === "training" ? "Exercises" : "Meals"} sheet.`);
        return;
      }

      const rowErrors = type === "training"
        ? validateTrainingRows(rows)
        : validateNutritionRows(rows);

      if (rowErrors.length > 0) {
        // Show first 3 errors to avoid flooding
        const shown = rowErrors.slice(0, 3);
        const extra = rowErrors.length > 3 ? ` (+${rowErrors.length - 3} more)` : "";
        toast.error("Fix these errors in your file:\n" + shown.join("\n") + extra, { duration: 8000 });
        return;
      }

      // ── Build payload & import ─────────────────────────────────────────

      let payload: any;
      if (type === "training") {
        payload = {
          type: "training_plan", title, description,
          exercises: rows.map((r, i) => ({
            name:      String(r[0]).trim(),
            sets:      Number(r[1]),
            reps:      r[2] !== "" ? String(r[2]).trim() : null,
            rest:      r[3] !== "" ? Number(r[3]) : null,
            dayOfWeek: r[4] !== "" ? DAY_NAMES.indexOf(String(r[4]).trim()) : null,
            order:     i + 1,
          })),
        };
      } else {
        payload = {
          type: "nutrition_plan", title, description,
          meals: rows.map((r, i) => ({
            name:        String(r[0]).trim(),
            mealTime:    r[1] !== "" ? String(r[1]).trim() : null,
            calories:    r[2] !== "" ? Number(r[2]) : null,
            protein:     r[3] !== "" ? Number(r[3]) : null,
            carbs:       r[4] !== "" ? Number(r[4]) : null,
            fats:        r[5] !== "" ? Number(r[5]) : null,
            ingredients: r[6] !== "" ? String(r[6]).trim() : null,
            order:       i + 1,
          })),
        };
      }

      const endpoint = type === "training" ? "/api/coach/plans/import" : "/api/nutrition/plans/import";
      const created: any = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(payload) });

      const patchKey = type === "training" ? "planId" : "nutritionPlanId";
      await apiFetch(`/api/coaches/${coachId}/clients/${clientId}`, {
        method: "PATCH", body: JSON.stringify({ [patchKey]: created.id }),
      });
      qc.invalidateQueries({ queryKey: ["coach-client-details", coachId, clientId] });
      qc.invalidateQueries({ queryKey: type === "training" ? ["coach-plans"] : ["coach-nutrition-plans"] });
      toast.success(`"${created.title}" imported and assigned!`);
      if (type === "training") { setTrainOpen(false); } else { setDietOpen(false); }
    } catch (e: any) {
      toast.error("Import failed: " + e.message);
    }
  };

  const handleDeletePlan = async (plan: Plan, type: "training" | "diet") => {
    const url = type === "training" ? `/api/coach/plans/${plan.id}` : `/api/nutrition/plans/${plan.id}`;
    try {
      await apiFetch(url, { method: "DELETE" });
      toast.success("Plan deleted.");
      if (type === "training") { qc.invalidateQueries({ queryKey: ["coach-plans"] }); refetchTraining(); }
      else { qc.invalidateQueries({ queryKey: ["coach-nutrition-plans"] }); refetchNutrition(); }
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleSaveTrainPlan = async () => {
    if (!planTitle.trim()) return toast.error("Title is required.");
    setSaving(true);
    try {
      let planId = editingPlanId;

      if (planId) {
        // Update metadata
        await apiFetch(`/api/coach/plans/${planId}`, {
          method: "PATCH", body: JSON.stringify({ title: planTitle.trim(), description: planDesc.trim() || undefined }),
        });
        // Delete removed exercises
        await Promise.all(removedExIds.map(id => apiFetch(`/api/coach/plans/${planId}/exercises/${id}`, { method: "DELETE" })));
        // Create new exercises (no id)
        const newExs = exercises.filter(e => !e.id && e.name.trim() && e.sets);
        await Promise.all(newExs.map((ex, i) =>
          apiFetch(`/api/coach/plans/${planId}/exercises`, {
            method: "POST",
            body: JSON.stringify({
              name: ex.name.trim(), sets: Number(ex.sets),
              reps: ex.reps.trim() || undefined,
              rest: ex.rest ? Number(ex.rest) : undefined,
              dayOfWeek: ex.dayOfWeek !== "" ? Number(ex.dayOfWeek) : undefined,
              order: exercises.filter(e => e.id).length + i + 1,
            }),
          })
        ));
        toast.success("Plan updated!");
      } else {
        // Create plan
        const plan: any = await apiFetch("/api/coach/plans", {
          method: "POST", body: JSON.stringify({ title: planTitle.trim(), description: planDesc.trim() || undefined }),
        });
        planId = plan.id;
        const validExs = exercises.filter(e => e.name.trim() && e.sets);
        await Promise.all(validExs.map((ex, i) =>
          apiFetch(`/api/coach/plans/${planId}/exercises`, {
            method: "POST",
            body: JSON.stringify({
              name: ex.name.trim(), sets: Number(ex.sets),
              reps: ex.reps.trim() || undefined,
              rest: ex.rest ? Number(ex.rest) : undefined,
              dayOfWeek: ex.dayOfWeek !== "" ? Number(ex.dayOfWeek) : undefined,
              order: i + 1,
            }),
          })
        ));
        // Auto-assign if creating new
        await apiFetch(`/api/coaches/${coachId}/clients/${clientId}`, {
          method: "PATCH", body: JSON.stringify({ planId }),
        });
        qc.invalidateQueries({ queryKey: ["coach-client-details", coachId, clientId] });
        toast.success("Plan created and assigned!");
        setTrainOpen(false);
      }

      qc.invalidateQueries({ queryKey: ["coach-plans"] });
      resetTrainForm();
      setTrainView("list");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDietPlan = async () => {
    if (!dietTitle.trim()) return toast.error("Title is required.");
    setSaving(true);
    try {
      let planId = editingDietId;

      if (planId) {
        await apiFetch(`/api/nutrition/plans/${planId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: dietTitle.trim(), description: dietDesc.trim() || undefined,
            goal: dietGoal.trim() || undefined,
            dailyCalories: dietCals ? Number(dietCals) : undefined,
            proteinGrams: dietProtein ? Number(dietProtein) : undefined,
            carbsGrams: dietCarbs ? Number(dietCarbs) : undefined,
            fatGrams: dietFats ? Number(dietFats) : undefined,
          }),
        });
        await Promise.all(removedMealIds.map(id => apiFetch(`/api/nutrition/meals/${id}`, { method: "DELETE" })));
        const newMeals = meals.filter(m => !m.id && m.name.trim());
        await Promise.all(newMeals.map((m, i) =>
          apiFetch(`/api/nutrition/plans/${planId}/meals`, {
            method: "POST",
            body: JSON.stringify({
              mealName: m.name.trim(), mealTime: m.mealTime || undefined,
              calories: m.calories ? Number(m.calories) : undefined,
              proteinGrams: m.protein ? Number(m.protein) : undefined,
              carbsGrams: m.carbs ? Number(m.carbs) : undefined,
              fatGrams: m.fats ? Number(m.fats) : undefined,
              ingredients: m.ingredients.trim() || undefined,
              order: meals.filter(x => x.id).length + i + 1,
            }),
          })
        ));
        toast.success("Diet plan updated!");
      } else {
        const plan: any = await apiFetch("/api/nutrition/plans", {
          method: "POST",
          body: JSON.stringify({
            title: dietTitle.trim(), description: dietDesc.trim() || undefined,
            goal: dietGoal.trim() || undefined,
            dailyCalories: dietCals ? Number(dietCals) : undefined,
            proteinGrams: dietProtein ? Number(dietProtein) : undefined,
            carbsGrams: dietCarbs ? Number(dietCarbs) : undefined,
            fatGrams: dietFats ? Number(dietFats) : undefined,
          }),
        });
        planId = plan.id;
        const validMeals = meals.filter(m => m.name.trim());
        await Promise.all(validMeals.map((m, i) =>
          apiFetch(`/api/nutrition/plans/${planId}/meals`, {
            method: "POST",
            body: JSON.stringify({
              mealName: m.name.trim(), mealTime: m.mealTime || undefined,
              calories: m.calories ? Number(m.calories) : undefined,
              proteinGrams: m.protein ? Number(m.protein) : undefined,
              carbsGrams: m.carbs ? Number(m.carbs) : undefined,
              fatGrams: m.fats ? Number(m.fats) : undefined,
              ingredients: m.ingredients.trim() || undefined,
              order: i + 1,
            }),
          })
        ));
        await apiFetch(`/api/coaches/${coachId}/clients/${clientId}`, {
          method: "PATCH", body: JSON.stringify({ nutritionPlanId: planId }),
        });
        qc.invalidateQueries({ queryKey: ["coach-client-details", coachId, clientId] });
        toast.success("Diet plan created and assigned!");
        setDietOpen(false);
      }

      qc.invalidateQueries({ queryKey: ["coach-nutrition-plans"] });
      resetDietForm();
      setDietView("list");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAiDraft = async (type: "training" | "nutrition") => {
    setIsDrafting(true);
    try {
      const schemaHint = type === "training"
        ? `Reply with ONLY a raw JSON array (no prose, no markdown fences) of 4-8 exercises in exactly this shape:
[{"name": "Barbell Squat", "sets": 4, "reps": "8-10", "rest": 90, "dayOfWeek": 1}]
"dayOfWeek" is an integer 0-6 where 0=Sunday and 6=Saturday.`
        : `Reply with ONLY a raw JSON array (no prose, no markdown fences) of 3-6 meals in exactly this shape:
[{"name": "Grilled Chicken & Rice", "mealTime": "Lunch", "calories": 550, "protein": 45, "carbs": 60, "fats": 12, "ingredients": "chicken breast, rice, broccoli"}]
"mealTime" must be one of: Breakfast, Lunch, Dinner, Snack.`;

      // If the coach filled in body stats, steer the AI toward those targets.
      const goalInfo = NUTRITION_GOALS.find(g => g.value === dietGoal);
      const hasBodyStats = type === "nutrition" && !!dietWeight && !!dietHeight;
      const bodyStatsLine = hasBodyStats
        ? ` The client weighs ${dietWeight}kg and is ${dietHeight}cm tall, with a goal to ${(goalInfo?.label ?? "maintain weight").toLowerCase()}. Aim for roughly ${dietCals || "?"} kcal, ${dietProtein || "?"}g protein, ${dietCarbs || "?"}g carbs and ${dietFats || "?"}g fats per day spread across the meals.`
        : "";

      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "draft_plan",
          clientId,
          clientData: {
            fitnessLevel: profile?.fitnessLevel,
            recentWorkouts: coachClient.client?.workoutLogs,
            recentNutrition: coachClient.client?.foodEntries,
            progress: coachClient.client?.progress,
            ...(hasBodyStats ? {
              weightKg: Number(dietWeight),
              heightCm: Number(dietHeight),
              goal: goalInfo?.label ?? dietGoal,
              dailyTargets: { calories: dietCals, protein: dietProtein, carbs: dietCarbs, fats: dietFats },
            } : {}),
          },
          prompt: type === "training"
            ? `a workout plan for muscle gain, structured as ${TRAINING_SPLITS.find(s => s.value === aiSplit)?.prompt ?? "whichever split best fits this client"}.\n${schemaHint}`
            : `a balanced diet plan.${bodyStatsLine}\n${schemaHint}`,
        }),
      });
      const data = await res.json();
      const raw: string = data.result ?? "";

      const match = raw.match(/\[[\s\S]*\]/);
      if (!match) throw new Error("AI response wasn't structured JSON");
      const items = JSON.parse(match[0]);
      if (!Array.isArray(items) || items.length === 0) throw new Error("No suggestions returned");

      if (type === "training") {
        const rows: ExerciseRow[] = items
          .map((it: any): ExerciseRow => ({
            name:      String(it.name ?? it.exercise_name ?? "").trim(),
            sets:      it.sets != null ? String(it.sets) : "",
            reps:      it.reps != null ? String(it.reps) : "",
            rest:      it.rest != null ? String(it.rest) : (it.rest_seconds != null ? String(it.rest_seconds) : ""),
            dayOfWeek: it.dayOfWeek != null ? String(it.dayOfWeek) : (it.day_number != null ? String(it.day_number % 7) : ""),
          }))
          .filter((r) => r.name);
        if (rows.length === 0) throw new Error("No exercises returned");
        setExercises(prev => [...prev.filter(e => e.name.trim()), ...rows]);
      } else {
        const rows: MealRow[] = items
          .map((it: any): MealRow => ({
            name:        String(it.name ?? it.meal_name ?? "").trim(),
            mealTime:    String(it.mealTime ?? it.meal_time ?? ""),
            calories:    it.calories != null ? String(it.calories) : "",
            protein:     it.protein != null ? String(it.protein) : (it.protein_grams != null ? String(it.protein_grams) : ""),
            carbs:       it.carbs != null ? String(it.carbs) : (it.carbs_grams != null ? String(it.carbs_grams) : ""),
            fats:        it.fats != null ? String(it.fats) : (it.fat_grams != null ? String(it.fat_grams) : ""),
            ingredients: String(it.ingredients ?? ""),
          }))
          .filter((r) => r.name);
        if (rows.length === 0) throw new Error("No meals returned");
        setMeals(prev => [...prev.filter(m => m.name.trim()), ...rows]);
      }

      toast.success(type === "training" ? "AI exercises added below — review and save." : "AI meals added below — review and save.");
    } catch (error) {
      toast.error("Failed to generate AI draft");
    } finally {
      setIsDrafting(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  if (profileLoading || clientLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">Loading client details...</p>
      </div>
    );
  }

  if (!clientDetails?.coachClient) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <p className="text-muted-foreground text-lg">Client not found.</p>
        <Button variant="outline" onClick={() => router.push("/coach-dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
      </div>
    );
  }

  const { coachClient } = clientDetails;
  const profile    = coachClient.client.profile;
  const clientName = profile?.name || "Unknown Athlete";

  // ── Exercise builder (shared for create + edit) ──
  const ExerciseBuilder = () => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-sm font-semibold">Exercises</p>
        <div className="flex items-center gap-2">
          <Select value={aiSplit} onValueChange={setAiSplit}>
            <SelectTrigger className="text-xs h-7 w-[180px]"><SelectValue placeholder="Training split" /></SelectTrigger>
            <SelectContent>
              {TRAINING_SPLITS.map((s) => (
                <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost" size="sm"
            className="text-xs text-emerald-600 h-7 px-2 hover:bg-emerald-50"
            disabled={isDrafting}
            onClick={() => handleAiDraft("training")}
          >
            {isDrafting ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <SparklesIcon className="w-3 h-3 mr-1" />}
            Suggest with AI
          </Button>
        </div>
      </div>
      {exercises.map((ex, i) => (
        <div key={i} className="border border-border rounded-lg p-3 space-y-2 bg-secondary/20">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-5 shrink-0 font-mono">{i+1}.</span>
            <Input placeholder="Exercise name *" value={ex.name} onChange={e => upEx(i, "name", e.target.value)} className="flex-1 min-w-0" />
            {exercises.length > 1 && (
              <button onClick={() => deleteExerciseRow(i)} className="text-muted-foreground hover:text-destructive shrink-0 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Input placeholder="Sets *" type="number" min="1" value={ex.sets}      onChange={e => upEx(i, "sets",      e.target.value)} />
            <Input placeholder="Reps"           value={ex.reps}      onChange={e => upEx(i, "reps",      e.target.value)} />
            <Input placeholder="Rest (s)" type="number" value={ex.rest}      onChange={e => upEx(i, "rest",      e.target.value)} />
            <Select value={ex.dayOfWeek} onValueChange={v => upEx(i, "dayOfWeek", v)}>
              <SelectTrigger className="text-xs h-9"><SelectValue placeholder="Day" /></SelectTrigger>
              <SelectContent>{DAYS.map((d, idx) => <SelectItem key={d} value={String(idx)}>{d}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full" onClick={() => setExercises(p => [...p, blankEx()])}>
        <Plus className="w-3 h-3 mr-1" /> Add Exercise
      </Button>
    </div>
  );

  // ── Meal builder (shared for create + edit) ──
  const MealBuilder = () => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Meals</p>
        <Button 
          variant="ghost" size="sm" 
          className="text-xs text-emerald-600 h-7 px-2 hover:bg-emerald-50"
          disabled={isDrafting}
          onClick={() => handleAiDraft("nutrition")}
        >
          {isDrafting ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <SparklesIcon className="w-3 h-3 mr-1" />}
          Suggest with AI
        </Button>
      </div>
      {meals.map((m, i) => (
        <div key={i} className="border border-border rounded-lg p-3 space-y-2 bg-secondary/20">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-5 shrink-0 font-mono">{i+1}.</span>
            <div className="flex-1 min-w-0 space-y-1">
              <label className="text-xs text-muted-foreground">Meal name *</label>
              <Input placeholder="e.g. Grilled Chicken & Rice" value={m.name} onChange={e => upMeal(i, "name", e.target.value)} />
            </div>
            {meals.length > 1 && (
              <button onClick={() => deleteMealRow(i)} className="text-muted-foreground hover:text-destructive shrink-0 transition-colors self-end mb-2">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Meal time</label>
              <Select value={m.mealTime} onValueChange={v => upMeal(i, "mealTime", v)}>
                <SelectTrigger className="text-xs h-9"><SelectValue placeholder="Select time" /></SelectTrigger>
                <SelectContent>{mealTimeOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Calories (kcal)</label>
              <Input placeholder="e.g. 550" type="number" value={m.calories} onChange={e => upMeal(i, "calories", e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Protein (g)</label>
              <Input placeholder="e.g. 45" type="number" value={m.protein} onChange={e => upMeal(i, "protein", e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Carbs (g)</label>
              <Input placeholder="e.g. 60" type="number" value={m.carbs} onChange={e => upMeal(i, "carbs", e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Fats (g)</label>
              <Input placeholder="e.g. 12" type="number" value={m.fats} onChange={e => upMeal(i, "fats", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Ingredients (optional)</label>
            <Textarea placeholder="e.g. chicken breast, rice, broccoli" value={m.ingredients} onChange={e => upMeal(i, "ingredients", e.target.value)} rows={2} className="resize-none text-sm" />
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full" onClick={() => setMeals(p => [...p, blankMeal()])}>
        <Plus className="w-3 h-3 mr-1" /> Add Meal
      </Button>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 mt-4 px-4 sm:px-0">
      <Button variant="ghost" className="mb-2 text-muted-foreground hover:text-foreground" onClick={() => router.push("/coach-dashboard")}>
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Roster
      </Button>

      {/* ── Header ── */}
      <Card className="bg-card border-border shadow-premium overflow-hidden border-l-4 border-l-primary relative">
        <div className="absolute top-0 right-0 bg-primary/10 text-primary px-4 py-1 rounded-bl-xl font-bold text-sm">{coachClient.status}</div>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
            <Avatar className="w-24 h-24 md:w-28 md:h-28 border-4 border-background shadow-xl">
              <AvatarImage src={profile?.avatarUrl} />
              <AvatarFallback className="bg-primary/20 text-primary text-3xl font-heading">{clientName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 text-center md:text-left space-y-2 min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold font-heading">{clientName}</h1>
              <p className="text-muted-foreground text-sm">{coachClient.client.email}</p>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3">
                <Badge variant="secondary"><Activity className="w-3 h-3 mr-1" />{profile?.fitnessLevel || "Beginner"}</Badge>
                {profile?.location && <Badge variant="secondary">{profile.location}</Badge>}
                <Badge variant="outline">Since {format(new Date(coachClient.createdAt), "MMM yyyy")}</Badge>
              </div>
            </div>
            <Button className="w-full md:w-auto mt-2 md:mt-0" onClick={() => { setSelectedStatus(coachClient.status); setManageOpen(true); }}>
              <Settings className="w-4 h-4 mr-2" /> Manage Client
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── AI Analysis ── */}
      <AIClientAnalysis clientId={clientId} clientData={{
        fitnessLevel: profile?.fitnessLevel,
        recentWorkouts: coachClient.client?.workoutLogs,
        recentNutrition: coachClient.client?.foodEntries,
        progress: coachClient.client?.progress,
        currentPlan: coachClient.plan
      }} />

      {/* ── Manage Client Dialog ── */}
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="w-[95vw] sm:max-w-sm">
          <DialogHeader><DialogTitle>Manage Client</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Client Status</p>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" disabled={!selectedStatus || updateClient.isPending} onClick={handleUpdateStatus}>
              {updateClient.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Training Plan Dialog ── */}
      <Dialog open={trainOpen} onOpenChange={o => { setTrainOpen(o); if (!o) { resetTrainForm(); setTrainView("list"); setSelectedPlanId(""); } }}>
        <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[90vh] flex flex-col gap-0 p-0">
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-border shrink-0">
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              {trainView !== "list" && (
                <button onClick={() => { setTrainView("list"); resetTrainForm(); }} className="text-muted-foreground hover:text-foreground">
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {trainView === "list" ? "Training Plans" : trainView === "create" ? "Create Training Plan" : `Edit: ${planTitle}`}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 overflow-auto">
            <div className="px-5 py-4 space-y-4">

              {/* LIST VIEW */}
              {trainView === "list" && (
                <>
                  {trainingPlans?.length ? (
                    <div className="space-y-2">
                      {trainingPlans.map(p => (
                        <div key={p.id}
                          className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${selectedPlanId === p.id ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/40"}`}
                          onClick={() => setSelectedPlanId(p.id === selectedPlanId ? "" : p.id)}
                        >
                          <Dumbbell className="w-4 h-4 text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{p.title}</p>
                            {p.description && <p className="text-xs text-muted-foreground truncate">{p.description}</p>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={e => { e.stopPropagation(); openEditPlan(p); }}
                              className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Edit">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); handleExportPlan(p, "training"); }}
                              className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Export JSON">
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); handleDeletePlan(p, "training"); }}
                              className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            {selectedPlanId === p.id && <CheckCircle2 className="w-4 h-4 text-primary" />}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-6">No training plans yet.</p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <Button className="flex-1" disabled={!selectedPlanId || updateClient.isPending} onClick={handleAssignPlan}>
                      {updateClient.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Assign Selected
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => { resetTrainForm(); setTrainView("create"); }}>
                      <Plus className="w-4 h-4 mr-2" /> Create New
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => trainFileRef.current?.click()}>
                      <Upload className="w-4 h-4 mr-2" /> Import
                    </Button>
                  </div>
                  <input ref={trainFileRef} type="file" accept=".xlsx" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleImportFile(f, "training"); e.target.value = ""; }} />
                </>
              )}

              {/* CREATE / EDIT VIEW */}
              {(trainView === "create" || trainView === "edit") && (
                <div className="space-y-4">
                  <Input placeholder="Plan title *" value={planTitle} onChange={e => setPlanTitle(e.target.value)} />
                  <Textarea placeholder="Description (optional)" value={planDesc} onChange={e => setPlanDesc(e.target.value)} rows={2} className="resize-none" />
                  <ExerciseBuilder />
                  <Button className="w-full" disabled={!planTitle.trim() || saving} onClick={handleSaveTrainPlan}>
                    {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    {trainView === "edit" ? "Save Changes" : "Create & Assign"}
                  </Button>
                </div>
              )}

            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ── Nutrition Plan Dialog ── */}
      <Dialog open={dietOpen} onOpenChange={o => { setDietOpen(o); if (!o) { resetDietForm(); setDietView("list"); setSelectedDietId(""); } }}>
        <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[90vh] flex flex-col gap-0 p-0">
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-border shrink-0">
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              {dietView !== "list" && (
                <button onClick={() => { setDietView("list"); resetDietForm(); }} className="text-muted-foreground hover:text-foreground">
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {dietView === "list" ? "Nutrition Plans" : dietView === "create" ? "Create Nutrition Plan" : `Edit: ${dietTitle}`}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 overflow-auto">
            <div className="px-5 py-4 space-y-4">

              {/* LIST VIEW */}
              {dietView === "list" && (
                <>
                  {nutritionPlans?.length ? (
                    <div className="space-y-2">
                      {nutritionPlans.map(p => (
                        <div key={p.id}
                          className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${selectedDietId === p.id ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/40"}`}
                          onClick={() => setSelectedDietId(p.id === selectedDietId ? "" : p.id)}
                        >
                          <Utensils className="w-4 h-4 text-green-500 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{p.title}</p>
                            {p.description && <p className="text-xs text-muted-foreground truncate">{p.description}</p>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={e => { e.stopPropagation(); openEditDiet(p); }}
                              className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Edit">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); handleExportPlan(p, "diet"); }}
                              className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Export JSON">
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); handleDeletePlan(p, "diet"); }}
                              className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            {selectedDietId === p.id && <CheckCircle2 className="w-4 h-4 text-primary" />}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-6">No nutrition plans yet.</p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <Button className="flex-1" disabled={!selectedDietId || updateClient.isPending} onClick={handleAssignDiet}>
                      {updateClient.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Assign Selected
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => { resetDietForm(); setDietView("create"); }}>
                      <Plus className="w-4 h-4 mr-2" /> Create New
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => dietFileRef.current?.click()}>
                      <Upload className="w-4 h-4 mr-2" /> Import
                    </Button>
                  </div>
                  <input ref={dietFileRef} type="file" accept=".xlsx" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleImportFile(f, "diet"); e.target.value = ""; }} />
                </>
              )}

              {/* CREATE / EDIT VIEW */}
              {(dietView === "create" || dietView === "edit") && (
                <div className="space-y-4">
                  <Input placeholder="Plan title *" value={dietTitle} onChange={e => setDietTitle(e.target.value)} />
                  <Textarea placeholder="Description (optional)" value={dietDesc} onChange={e => setDietDesc(e.target.value)} rows={2} className="resize-none" />
                  <div>
                    <p className="text-sm font-semibold mb-2">Client Stats &amp; Goal</p>
                    <p className="text-xs text-muted-foreground mb-2">Used to auto-calculate the daily targets below — not saved to the client's profile.</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Weight (kg)</label>
                        <Input placeholder="e.g. 80" type="number" min="0" value={dietWeight} onChange={e => setDietWeight(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Height (cm)</label>
                        <Input placeholder="e.g. 180" type="number" min="0" value={dietHeight} onChange={e => setDietHeight(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Goal</label>
                        <Select value={dietGoal} onValueChange={setDietGoal}>
                          <SelectTrigger className="text-xs h-9"><SelectValue placeholder="Select goal" /></SelectTrigger>
                          <SelectContent>
                            {NUTRITION_GOALS.map(g => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-semibold">Daily Targets (optional)</p>
                      <Button
                        variant="ghost" size="sm"
                        className="text-xs text-emerald-600 h-7 px-2 hover:bg-emerald-50"
                        onClick={handleCalcTargets}
                      >
                        <Calculator className="w-3 h-3 mr-1" /> Auto-calculate
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Calories (kcal)</label>
                        <Input placeholder="e.g. 2200" type="number" value={dietCals} onChange={e => setDietCals(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Protein (g)</label>
                        <Input placeholder="e.g. 160" type="number" value={dietProtein} onChange={e => setDietProtein(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Carbs (g)</label>
                        <Input placeholder="e.g. 220" type="number" value={dietCarbs} onChange={e => setDietCarbs(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Fats (g)</label>
                        <Input placeholder="e.g. 70" type="number" value={dietFats} onChange={e => setDietFats(e.target.value)} />
                      </div>
                    </div>
                  </div>
                  <MealBuilder />
                  <Button className="w-full" disabled={!dietTitle.trim() || saving} onClick={handleSaveDietPlan}>
                    {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    {dietView === "edit" ? "Save Changes" : "Create & Assign"}
                  </Button>
                </div>
              )}

            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ── Tabs ── */}
      <Tabs defaultValue="training" className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-auto bg-secondary/50 rounded-xl p-1 gap-1">
          <TabsTrigger value="training"  className="rounded-lg py-2 text-xs sm:text-sm flex gap-1 sm:gap-2"><Dumbbell      className="w-4 h-4 hidden sm:block" />Training</TabsTrigger>
          <TabsTrigger value="nutrition" className="rounded-lg py-2 text-xs sm:text-sm flex gap-1 sm:gap-2"><Utensils      className="w-4 h-4 hidden sm:block" />Nutrition</TabsTrigger>
          <TabsTrigger value="progress"  className="rounded-lg py-2 text-xs sm:text-sm flex gap-1 sm:gap-2"><TrendingUp    className="w-4 h-4 hidden sm:block" />Progress</TabsTrigger>
          <TabsTrigger value="chat"      className="rounded-lg py-2 text-xs sm:text-sm flex gap-1 sm:gap-2"><MessageSquare className="w-4 h-4 hidden sm:block" />Chat</TabsTrigger>
        </TabsList>

        {/* Training tab */}
        <TabsContent value="training" className="mt-6 space-y-4 animate-in fade-in zoom-in-95">
          {coachClient.plan ? (
            <Card className="border-primary/20 shadow-premium">
              <CardHeader className="bg-primary/5 rounded-t-xl border-b border-border">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                  <div>
                    <CardTitle className="text-xl sm:text-2xl text-primary">{coachClient.plan.title}</CardTitle>
                    {coachClient.plan.description && <CardDescription className="mt-1">{coachClient.plan.description}</CardDescription>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge>Active Plan</Badge>
                    <Button size="sm" variant="outline" onClick={() => { setSelectedPlanId(""); setTrainOpen(true); }}>Change</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {coachClient.plan.exercises?.length > 0 ? (
                  <div className="divide-y divide-border">
                    {coachClient.plan.exercises.map((ex: any) => (
                      <div key={ex.id} className="p-3 sm:p-4 hover:bg-secondary/20 transition-colors flex justify-between items-center gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">{ex.order}</div>
                          <span className="font-semibold text-sm sm:text-base truncate">{ex.name}</span>
                        </div>
                        <div className="flex gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground shrink-0">
                          <span>{ex.sets}×</span>
                          {ex.reps && <span>{ex.reps}</span>}
                          {ex.rest && <span>{ex.rest}s</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-muted-foreground italic text-sm">No exercises added yet.</div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="text-center py-16 border-2 border-dashed border-border rounded-xl">
              <Dumbbell className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground mb-4">No training plan assigned.</p>
              <Button variant="outline" onClick={() => { setSelectedPlanId(""); setTrainOpen(true); }}>Assign Plan</Button>
            </div>
          )}
        </TabsContent>

        {/* Nutrition tab */}
        <TabsContent value="nutrition" className="mt-6 space-y-4 animate-in fade-in zoom-in-95">
          {coachClient.nutritionPlan ? (
            <Card className="border-green-500/20 shadow-premium">
              <CardHeader className="bg-green-500/5 rounded-t-xl border-b border-border">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                  <div>
                    <CardTitle className="text-xl sm:text-2xl text-green-500">{coachClient.nutritionPlan.title}</CardTitle>
                    {coachClient.nutritionPlan.description && <CardDescription className="mt-1">{coachClient.nutritionPlan.description}</CardDescription>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="text-green-500 border-green-500/30 bg-green-500/10">Active Diet</Badge>
                    <Button size="sm" variant="outline" onClick={() => { setSelectedDietId(""); setDietOpen(true); }}>Change</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {coachClient.nutritionPlan.meals?.length > 0 ? (
                  <div className="divide-y divide-border">
                    {coachClient.nutritionPlan.meals.map((meal: any) => (
                      <div key={meal.id} className="p-3 sm:p-4 hover:bg-secondary/20 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                          <div>
                            <span className="font-bold flex items-center gap-2 text-sm sm:text-base">
                              <Utensils className="w-4 h-4 text-green-500 shrink-0" />{meal.name}
                              {meal.mealTime && <span className="text-xs font-normal text-muted-foreground">({meal.mealTime})</span>}
                            </span>
                            {meal.ingredients && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{meal.ingredients}</p>}
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            {meal.calories && <Badge variant="secondary" className="text-xs">{meal.calories} kcal</Badge>}
                            {meal.protein  && <Badge variant="outline" className="text-xs border-red-500/30 text-red-400">P:{meal.protein}g</Badge>}
                            {meal.carbs    && <Badge variant="outline" className="text-xs border-blue-500/30 text-blue-400">C:{meal.carbs}g</Badge>}
                            {meal.fats     && <Badge variant="outline" className="text-xs border-yellow-500/30 text-yellow-400">F:{meal.fats}g</Badge>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-muted-foreground italic text-sm">No meals added yet.</div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="text-center py-16 border-2 border-dashed border-border rounded-xl">
              <Utensils className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground mb-4">No nutrition plan assigned.</p>
              <Button variant="outline" onClick={() => { setSelectedDietId(""); setDietOpen(true); }}>Assign Diet</Button>
            </div>
          )}
        </TabsContent>

        {/* Progress tab */}
        <TabsContent value="progress" className="mt-6 animate-in fade-in zoom-in-95">
          <Card className="shadow-premium overflow-hidden">
            <CardHeader className="bg-secondary/30">
              <CardTitle className="text-lg sm:text-xl flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" />Progress Tracking</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {coachClient.client.progress?.length ? (
                <div className="divide-y divide-border">
                  {coachClient.client.progress.map((log: any) => (
                    <div key={log.id} className="p-3 sm:p-4 flex justify-between items-center hover:bg-secondary/10">
                      <div>
                        <span className="font-semibold capitalize">{log.category}</span>
                        <div className="text-xs text-muted-foreground flex items-center mt-0.5">
                          <Calendar className="w-3 h-3 mr-1" />{format(new Date(log.recordedAt), "dd MMM yyyy")}
                        </div>
                      </div>
                      <div className="flex items-end gap-1">
                        <span className="text-xl sm:text-2xl font-bold font-heading">{log.value}</span>
                        <span className="text-muted-foreground pb-0.5 text-sm">{log.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <Activity className="w-10 h-10 mx-auto text-muted-foreground/20 mb-3" />
                  <p className="text-muted-foreground text-sm">Client has not logged any progress yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Chat tab */}
        <TabsContent value="chat" className="mt-6 animate-in fade-in zoom-in-95">
          {/* Hidden file inputs */}
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setMediaPreview({ file: f, objectUrl: URL.createObjectURL(f), mediaType: "image" });
            e.target.value = "";
          }} />
          <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setMediaPreview({ file: f, objectUrl: URL.createObjectURL(f), mediaType: "video" });
            e.target.value = "";
          }} />

          <Card className="border-border shadow-premium flex flex-col h-[500px] sm:h-[600px] overflow-hidden bg-background">
            <CardHeader className="border-b border-border bg-card py-3 sm:py-4 shrink-0">
              <div className="flex items-center gap-3">
                <Avatar className="w-9 h-9 sm:w-10 sm:h-10">
                  <AvatarImage src={profile?.avatarUrl} />
                  <AvatarFallback>{clientName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-base sm:text-lg leading-none font-bold">{clientName}</CardTitle>
                  <span className="text-xs text-green-500 font-medium">● Active</span>
                </div>
                {isRecording && (
                  <div className="ml-auto flex-1 flex items-center gap-2 px-2">
                    <RecordingWave analyserRef={analyserRef} seconds={recordSecs} />
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-0 overflow-hidden bg-secondary/10 flex flex-col shrink min-h-0">
              <div className="px-4 py-2 border-b border-white/5">
                <AICoachDraft 
                   clientContext={{ 
                     lastLogs: clientDetails?.coachClient?.client?.workoutLogs?.slice(-3),
                     lastChat: messages?.slice(-5).map(m => m.content)
                   }} 
                   onSelectDraft={(txt) => setNewMessage(txt)}
                />
              </div>
              <ScrollArea className="flex-1 p-3 sm:p-4" ref={scrollRef}>
                <div className="space-y-3 pb-4">
                  {messagesLoading ? (
                    <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                  ) : messages?.length === 0 ? (
                    <div className="text-center p-8 text-muted-foreground text-sm">Start of your conversation. Send a welcome message!</div>
                  ) : (
                    messages?.map(msg => (
                      <ChatBubble key={msg.id} msg={msg} mine={msg.senderId === coachId} />
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>

            {/* Media preview */}
            {mediaPreview && (
              <div className="px-3 py-2 border-t border-border bg-secondary/20 shrink-0">
                <div className="flex items-start gap-2">
                  {mediaPreview.mediaType === "image"
                    ? <img src={mediaPreview.objectUrl} alt="preview" className="h-16 rounded-md object-cover" />
                    : <video src={mediaPreview.objectUrl} className="h-16 rounded-md" />
                  }
                  <button onClick={() => { URL.revokeObjectURL(mediaPreview.objectUrl); setMediaPreview(null); }} className="text-muted-foreground hover:text-foreground mt-1">
                    <X className="w-4 h-4" />
                  </button>
                  <Button size="sm" className="ml-auto self-center" onClick={handleSendMedia} disabled={isSendingMedia}>
                    {isSendingMedia && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
                    Send
                  </Button>
                </div>
              </div>
            )}

            <div className="p-2 sm:p-3 bg-card border-t border-border shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-secondary/50 transition-colors shrink-0" onClick={() => photoInputRef.current?.click()} title="Send photo">
                  <ImageIcon className="w-5 h-5" />
                </button>
                <button className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-secondary/50 transition-colors shrink-0" onClick={() => videoInputRef.current?.click()} title="Send video">
                  <Video className="w-5 h-5" />
                </button>
                <button
                  className={`p-1.5 rounded-lg transition-colors shrink-0 ${isRecording ? "text-red-500 bg-red-500/10 animate-pulse" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
                  onClick={isRecording ? stopRecording : startRecording}
                  title={isRecording ? "Stop recording" : "Record voice message"}
                  disabled={isSendingMedia}
                >
                  {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <form onSubmit={e => { e.preventDefault(); if (!newMessage.trim()) return; sendMessage.mutate(newMessage.trim()); }} className="flex-1 flex items-center gap-2">
                  <Input
                    placeholder={`Message ${clientName}...`}
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    className="flex-1 rounded-full bg-secondary/50 border-transparent focus-visible:ring-primary/50"
                    disabled={sendMessage.isPending || isRecording}
                  />
                  <Button type="submit" size="icon" className="rounded-full w-10 h-10 shrink-0"
                    disabled={!newMessage.trim() || sendMessage.isPending}>
                    {sendMessage.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </form>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
