"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Loader2, Send, Dumbbell, Salad, MessageCircle, TrendingUp,
  CheckCircle2, Shield, Crown, MapPin, Clock, ChevronDown, ChevronRight,
  ImageIcon, Video, Mic, MicOff, X,
} from "lucide-react";
import { AudioMessage, RecordingWave } from "@/components/chat/AudioMessage";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { usePrice } from "@/hooks/usePrice";
import { AICoachRapport } from "@/components/coach/AICoachRapport";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Exercise {
  id: string; name: string; sets: number; reps: string | null;
  duration: number | null; rest: number | null; dayOfWeek: number | null; order: number;
}
interface Meal {
  id: string; name: string; calories: number | null; protein: number | null;
  carbs: number | null; fats: number | null; dayOfWeek: number | null;
  mealTime: string | null; ingredients: string | null; instructions: string | null; order: number;
}
interface CoachRelation {
  id: string; status: string; coachId: string;
  coach: { id: string; name: string | null; email: string | null; image: string | null };
  coachProfile: {
    bio: string | null; avatarUrl: string | null; isVerified: boolean | null;
    isVip: boolean | null; specialties: string[] | null; yearsExperience: number | null;
    hourlyRate: number | null; location: string | null;
  } | null;
  plan: { id: string; title: string; description: string | null; exercises: Exercise[] } | null;
  nutritionPlan: { id: string; title: string; description: string | null; meals: Meal[] } | null;
}
interface Message {
  id: string; senderId: string; content: string; createdAt: string; isRead: boolean;
}
interface ProgressEntry {
  id: string; category: string; value: number; unit: string; notes: string | null; recordedAt: string;
}

// ─── Message content parser ───────────────────────────────────────────────────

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

async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const fd = new FormData();
  const f = file instanceof File ? file : new File([file], filename ?? "recording.webm", { type: file.type });
  fd.append("file", f);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.url as string;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ExerciseDay({ day, exercises }: { day: number | null; exercises: Exercise[] }) {
  const [open, setOpen] = useState(true);
  const { t } = useTranslation();
  const label = day === null ? t("myCoach.dayGeneral") : t(`common.days.${day}`);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left">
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

function MealDay({ day, meals }: { day: number | null; meals: Meal[] }) {
  const [open, setOpen] = useState(true);
  const { t } = useTranslation();
  const label = day === null ? t("myCoach.dayGeneral") : t(`common.days.${day}`);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors text-left">
        <span className="font-semibold text-sm">{label}</span>
        {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
      {open && (
        <div className="divide-y divide-border">
          {meals.map((meal) => (
            <div key={meal.id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Salad className="w-4 h-4 text-green-500 shrink-0" />
                  <p className="font-medium text-sm">{meal.name}</p>
                </div>
                {meal.mealTime && <Badge variant="outline" className="text-xs shrink-0">{meal.mealTime}</Badge>}
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {meal.calories != null && <Badge variant="secondary" className="text-xs">{meal.calories} kcal</Badge>}
                {meal.protein != null && <Badge variant="outline" className="text-xs text-blue-400">{meal.protein}g protein</Badge>}
                {meal.carbs != null && <Badge variant="outline" className="text-xs text-yellow-400">{meal.carbs}g carbs</Badge>}
                {meal.fats != null && <Badge variant="outline" className="text-xs text-orange-400">{meal.fats}g fats</Badge>}
              </div>
              {meal.ingredients && <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{meal.ingredients}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Renders a single message bubble (text, image, audio, video)
function MessageBubble({ msg, isMe, coachAvatar, coachName }: {
  msg: Message; isMe: boolean; coachAvatar?: string; coachName?: string;
}) {
  const { media, text } = parseContent(msg.content);

  return (
    <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
      {!isMe && (
        <Avatar className="w-7 h-7 mr-2 shrink-0 self-end">
          <AvatarImage src={coachAvatar} />
          <AvatarFallback className="text-xs">{coachName?.charAt(0) ?? "C"}</AvatarFallback>
        </Avatar>
      )}
      <div className={`max-w-[75%] rounded-2xl overflow-hidden text-sm ${isMe ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-secondary text-foreground rounded-bl-sm"}`}>
        {media?.type === "image" && (
          <a href={media.url} target="_blank" rel="noreferrer">
            <img src={media.url} alt="photo" className="max-w-full max-h-64 object-cover" />
          </a>
        )}
        {media?.type === "audio" && (
          <AudioMessage url={media.url} isMe={isMe} messageId={msg.id} />
        )}
        {media?.type === "video" && (
          <video src={media.url} controls className="max-w-full max-h-52" />
        )}
        {(text || !media) && (
          <div className="px-3.5 py-2">{text || msg.content}</div>
        )}
        <div className={`text-[10px] px-3.5 pb-1.5 ${isMe ? "text-primary-foreground/60 text-right" : "text-muted-foreground"}`}>
          {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}

// ─── Sport codes ──────────────────────────────────────────────────────────────

function useSportCodes() {
  return useQuery<{ id: number; type: string; englishDescription: string; arabicDescription: string; frenchDescription: string }[]>({
    queryKey: ["sport-codes"],
    queryFn: async () => {
      const res = await fetch("/api/codes?parentType=SPORT&exploitable=true");
      if (!res.ok) throw new Error("Failed to fetch sport codes");
      return res.json();
    },
  });
}

// ─── Progress chart ────────────────────────────────────────────────────────────

const PROGRESS_CATEGORIES = [
  { value: "weight",   label: "Weight",          unit: "kg",    color: "#6366f1" },
  { value: "bodyfat",  label: "Body Fat",         unit: "%",     color: "#f59e0b" },
  { value: "muscle",   label: "Muscle Mass",      unit: "kg",    color: "#10b981" },
  { value: "calories", label: "Calories",         unit: "kcal",  color: "#ef4444" },
  { value: "steps",    label: "Steps",            unit: "steps", color: "#3b82f6" },
  { value: "pr",       label: "Personal Record",  unit: "kg",    color: "#8b5cf6" },
];

function ProgressChart({ entries, category }: { entries: ProgressEntry[]; category: string }) {
  const { t } = useTranslation();
  const cat = PROGRESS_CATEGORIES.find((c) => c.value === category);
  const data = entries
    .filter((e) => e.category === category)
    .slice()
    .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
    .slice(-30)
    .map((e) => ({
      date: new Date(e.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      value: e.value,
    }));

  if (data.length < 2) {
    return (
      <div className="h-40 flex items-center justify-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
        {data.length === 0 ? t("aiCoach.noChartData") : t("aiCoach.chartNeedMore")}
      </div>
    );
  }

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${category}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={cat?.color ?? "#6366f1"} stopOpacity={0.3} />
              <stop offset="95%" stopColor={cat?.color ?? "#6366f1"} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => [`${v} ${cat?.unit ?? ""}`, t(`aiCoach.cat_${category}`)]}
          />
          <Area type="monotone" dataKey="value" stroke={cat?.color ?? "#6366f1"} fill={`url(#grad-${category})`} strokeWidth={2} dot={{ r: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MyCoachPage() {
  const { t, i18n } = useTranslation();
  const { data: sportCodes } = useSportCodes();

  const getCodeLabel = (code: { englishDescription: string; arabicDescription: string; frenchDescription: string }) => {
    if (i18n.language === "ar") return code.arabicDescription;
    if (i18n.language === "fr") return code.frenchDescription;
    return code.englishDescription;
  };
  const getSpecialtyLabel = (type: string) => {
    const code = sportCodes?.find((c) => c.type === type);
    return code ? getCodeLabel(code) : type.replace(/_/g, " ");
  };
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [mediaPreview, setMediaPreview] = useState<{ file: File; objectUrl: string; mediaType: "image" | "video" } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSendingMedia, setIsSendingMedia] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef  = useRef<Blob[]>([]);
  const audioMimeRef    = useRef<string>("");
  const analyserRef     = useRef<AnalyserNode | null>(null);
  const audioCtxRef     = useRef<AudioContext | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Progress state
  const [progCategory, setProgCategory] = useState("weight");
  const [progValue, setProgValue] = useState("");
  const [progNotes, setProgNotes] = useState("");

  // ── Queries ─────────────────────────────────────────────────────────────────

  const { data: relation, isLoading } = useQuery<CoachRelation | null>({
    queryKey: ["my-coach"],
    queryFn: () => apiFetch<CoachRelation | null>("/api/client/my-coach"),
  });

  const coachId = relation?.coachId;

  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["my-coach-messages", coachId],
    queryFn: () => apiFetch<Message[]>(`/api/client/my-coach/messages?coachId=${coachId}`),
    enabled: !!coachId,
    refetchInterval: 5000,
  });

  const { data: progress = [] } = useQuery<ProgressEntry[]>({
    queryKey: ["my-progress"],
    queryFn: () => apiFetch<ProgressEntry[]>("/api/progress"),
  });

  const hourlyRateFormatted = usePrice(relation?.coachProfile?.hourlyRate ?? null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cleanup recording timer on unmount
  useEffect(() => () => { if (recordingTimerRef.current) clearInterval(recordingTimerRef.current); }, []);

  // ── Chat mutations ───────────────────────────────────────────────────────────

  const sendMessage = useMutation({
    mutationFn: (content: string) =>
      apiFetch("/api/client/my-coach/messages", {
        method: "POST",
        body: JSON.stringify({ coachId, content }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-coach-messages", coachId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSendText = () => {
    if (!chatInput.trim()) return;
    sendMessage.mutate(chatInput.trim());
    setChatInput("");
  };

  const handleSendMedia = async () => {
    if (!mediaPreview) return;
    setIsSendingMedia(true);
    try {
      const url = await uploadFile(mediaPreview.file);
      const content = JSON.stringify({ type: mediaPreview.mediaType, url });
      sendMessage.mutate(content);
      URL.revokeObjectURL(mediaPreview.objectUrl);
      setMediaPreview(null);
    } catch (e: any) {
      toast.error(e.message ?? t("myCoach.uploadFailed"));
    } finally {
      setIsSendingMedia(false);
    }
  };

  // ── Audio recording ──────────────────────────────────────────────────────────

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
          const content = JSON.stringify({ type: "audio", url });
          sendMessage.mutate(content);
        } catch (e: any) {
          toast.error(e.message ?? t("myCoach.uploadFailed"));
        } finally {
          setIsSendingMedia(false);
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    } catch {
      toast.error(t("myCoach.micDenied"));
    }
  }, [sendMessage]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    setIsRecording(false);
    setRecordingSeconds(0);
  }, []);

  // ── Progress mutation ────────────────────────────────────────────────────────

  const logProgress = useMutation({
    mutationFn: () => {
      const cat = PROGRESS_CATEGORIES.find((c) => c.value === progCategory)!;
      return apiFetch("/api/progress", {
        method: "POST",
        body: JSON.stringify({ category: progCategory, value: parseFloat(progValue), unit: cat.unit, notes: progNotes || null }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-progress"] });
      toast.success(t("aiCoach.progressLogged"));
      setProgValue("");
      setProgNotes("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Derived ──────────────────────────────────────────────────────────────────

  const coach = relation?.coach;
  const profile = relation?.coachProfile;
  const plan = relation?.plan;
  const nutritionPlan = relation?.nutritionPlan;

  const exercisesByDay = plan?.exercises.reduce<Record<string, Exercise[]>>((acc, ex) => {
    const key = String(ex.dayOfWeek ?? "null");
    (acc[key] ??= []).push(ex);
    return acc;
  }, {}) ?? {};

  const mealsByDay = nutritionPlan?.meals.reduce<Record<string, Meal[]>>((acc, m) => {
    const key = String(m.dayOfWeek ?? "null");
    (acc[key] ??= []).push(m);
    return acc;
  }, {}) ?? {};

  // ── Loading / no coach ───────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">{t("myCoach.loading")}</p>
      </div>
    );
  }

  if (!relation) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center space-y-4">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
          <Dumbbell className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-2xl font-heading font-bold">{t("myCoach.noCoach")}</h1>
        <p className="text-muted-foreground">{t("myCoach.noCoachDesc")}</p>
        <Link href="/coaches"><Button className="mt-2">{t("myCoach.browseCoaches")}</Button></Link>
      </div>
    );
  }

  const avatarSrc = profile?.avatarUrl ?? coach?.image ?? undefined;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">

      {/* Coach card */}
      <Card className="bg-card border-border shadow-premium overflow-hidden border-t-4 border-t-primary">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="relative shrink-0">
              <Avatar className={`w-24 h-24 border-4 border-background shadow-xl ${profile?.isVip ? "ring-4 ring-yellow-400/50" : ""}`}>
                <AvatarImage src={avatarSrc} />
                <AvatarFallback className="bg-primary text-primary-foreground text-3xl">{coach?.name?.charAt(0) ?? "C"}</AvatarFallback>
              </Avatar>
              {profile?.isVerified && (
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1.5 border-2 border-background">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                <h1 className="text-2xl font-heading font-bold">{coach?.name ?? t("myCoach.yourCoach")}</h1>
                {profile?.isVip && <Badge className="bg-gradient-to-r from-yellow-400 to-amber-500 text-black text-xs"><Crown className="w-3 h-3 mr-1" />VIP</Badge>}
                {profile?.isVerified && <Badge variant="secondary" className="bg-blue-500/10 text-blue-400 text-xs"><Shield className="w-3 h-3 mr-1" />Verified</Badge>}
              </div>
              {profile?.bio && <p className="text-muted-foreground text-sm">{profile.bio}</p>}
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start text-xs text-muted-foreground">
                {profile?.yearsExperience != null && <span className="flex items-center gap-1 bg-secondary/50 px-2.5 py-1 rounded-full"><Clock className="w-3 h-3" />{t("myCoach.expYears", { y: profile.yearsExperience })}</span>}
                {profile?.hourlyRate != null && hourlyRateFormatted && <span className="bg-secondary/50 px-2.5 py-1 rounded-full font-bold text-primary">{hourlyRateFormatted}{t("coaches.perHour")}</span>}
                {profile?.location && <span className="flex items-center gap-1 bg-secondary/50 px-2.5 py-1 rounded-full"><MapPin className="w-3 h-3" />{profile.location}</span>}
              </div>
              {profile?.specialties && (profile.specialties as string[]).length > 0 && (
                <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
                  {(profile.specialties as string[]).slice(0, 4).map((s) => (
                    <Badge key={s} variant="outline" className="text-xs bg-primary/5">{getSpecialtyLabel(s)}</Badge>
                  ))}
                </div>
              )}
            </div>
            <Badge variant={relation.status === "ACTIVE" ? "default" : "secondary"} className="shrink-0 self-start">
              {t(`myCoach.status.${relation.status}`)}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <AICoachRapport interactionData={{ messagesCount: messages.length, status: relation.status }} />

      {/* Tabs */}
      <Tabs defaultValue={plan ? "plan" : nutritionPlan ? "nutrition" : "chat"} className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-12 bg-secondary/50 rounded-xl p-1">
          <TabsTrigger value="plan" className="rounded-lg flex items-center gap-1.5">
            <Dumbbell className="w-4 h-4" /><span className="hidden sm:inline">{t("myCoach.tabTraining")}</span>
          </TabsTrigger>
          <TabsTrigger value="nutrition" className="rounded-lg flex items-center gap-1.5">
            <Salad className="w-4 h-4" /><span className="hidden sm:inline">{t("myCoach.tabNutrition")}</span>
          </TabsTrigger>
          <TabsTrigger value="chat" className="rounded-lg flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4" /><span className="hidden sm:inline">{t("myCoach.tabChat")}</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="rounded-lg flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" /><span className="hidden sm:inline">{t("myCoach.tabProgress")}</span>
          </TabsTrigger>
        </TabsList>

        {/* ── Training Plan ─────────────────────────────────────────── */}
        <TabsContent value="plan" className="mt-6 space-y-4">
          {plan ? (
            <>
              <div>
                <h2 className="text-xl font-bold">{plan.title}</h2>
                {plan.description && <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>}
              </div>
              {Object.keys(exercisesByDay).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(exercisesByDay).map(([day, exs]) => (
                    <ExerciseDay key={day} day={day === "null" ? null : Number(day)} exercises={exs} />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">{t("myCoach.noPlanExercises")}</p>
              )}
            </>
          ) : (
            <div className="text-center py-20 border-2 border-dashed border-border rounded-xl space-y-3">
              <Dumbbell className="w-12 h-12 mx-auto text-muted-foreground/30" />
              <p className="text-muted-foreground">{t("myCoach.noPlan")}</p>
              <p className="text-xs text-muted-foreground">{t("myCoach.noPlanDesc")}</p>
            </div>
          )}
        </TabsContent>

        {/* ── Nutrition Plan ──────────────────────────────────────────── */}
        <TabsContent value="nutrition" className="mt-6 space-y-4">
          {nutritionPlan ? (
            <>
              <div>
                <h2 className="text-xl font-bold">{nutritionPlan.title}</h2>
                {nutritionPlan.description && <p className="text-sm text-muted-foreground mt-1">{nutritionPlan.description}</p>}
              </div>
              {Object.keys(mealsByDay).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(mealsByDay).map(([day, ms]) => (
                    <MealDay key={day} day={day === "null" ? null : Number(day)} meals={ms} />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">{t("myCoach.noNutritionMeals")}</p>
              )}
            </>
          ) : (
            <div className="text-center py-20 border-2 border-dashed border-border rounded-xl space-y-3">
              <Salad className="w-12 h-12 mx-auto text-muted-foreground/30" />
              <p className="text-muted-foreground">{t("myCoach.noNutrition")}</p>
            </div>
          )}
        </TabsContent>

        {/* ── Chat ──────────────────────────────────────────────────── */}
        <TabsContent value="chat" className="mt-6">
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

          <Card className="bg-card border-border shadow-premium flex flex-col" style={{ height: "540px" }}>
            <CardHeader className="border-b border-border py-3 px-4 shrink-0">
              <div className="flex items-center gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={avatarSrc} />
                  <AvatarFallback>{coach?.name?.charAt(0) ?? "C"}</AvatarFallback>
                </Avatar>
                <CardTitle className="text-base">{coach?.name ?? "Coach"}</CardTitle>
                {isRecording && (
                  <div className="ml-auto flex-1 flex items-center gap-2 px-2">
                    <RecordingWave analyserRef={analyserRef} seconds={recordingSeconds} />
                  </div>
                )}
              </div>
            </CardHeader>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-2">
                  <MessageCircle className="w-10 h-10 text-muted-foreground/20" />
                  <p className="text-sm text-muted-foreground">{t("myCoach.noMessages")}</p>
                </div>
              )}
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  isMe={msg.senderId !== coachId}
                  coachAvatar={avatarSrc}
                  coachName={coach?.name ?? undefined}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Media preview */}
            {mediaPreview && (
              <div className="px-3 py-2 border-t border-border bg-secondary/20 shrink-0">
                <div className="flex items-start gap-2">
                  {mediaPreview.mediaType === "image" ? (
                    <img src={mediaPreview.objectUrl} alt="preview" className="h-20 rounded-md object-cover" />
                  ) : (
                    <video src={mediaPreview.objectUrl} className="h-20 rounded-md" />
                  )}
                  <button onClick={() => { URL.revokeObjectURL(mediaPreview.objectUrl); setMediaPreview(null); }} className="text-muted-foreground hover:text-foreground mt-1">
                    <X className="w-4 h-4" />
                  </button>
                  <Button size="sm" className="ml-auto self-center" onClick={handleSendMedia} disabled={isSendingMedia}>
                    {isSendingMedia ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                    {t("myCoach.send")}
                  </Button>
                </div>
              </div>
            )}

            {/* Input row */}
            <div className="p-3 border-t border-border shrink-0">
              <div className="flex items-center gap-2">
                {/* Photo */}
                <button
                  className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-secondary/50"
                  onClick={() => photoInputRef.current?.click()}
                  title="Send photo"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                {/* Video */}
                <button
                  className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-secondary/50"
                  onClick={() => videoInputRef.current?.click()}
                  title="Send video"
                >
                  <Video className="w-5 h-5" />
                </button>
                {/* Audio record */}
                <button
                  className={`p-1.5 rounded-lg transition-colors ${isRecording ? "text-red-500 bg-red-500/10 animate-pulse" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
                  onClick={isRecording ? stopRecording : startRecording}
                  title={isRecording ? "Stop recording" : "Record voice message"}
                  disabled={isSendingMedia}
                >
                  {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <form className="flex-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); handleSendText(); }}>
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={t("myCoach.messagePlaceholder")}
                    className="flex-1"
                    disabled={sendMessage.isPending || isRecording}
                  />
                  <Button type="submit" size="icon" disabled={!chatInput.trim() || sendMessage.isPending}>
                    {sendMessage.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </form>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* ── Progress ──────────────────────────────────────────────── */}
        <TabsContent value="progress" className="mt-6 space-y-6">

          {/* Chart */}
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  {t("aiCoach.progressChart")}
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  {PROGRESS_CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => setProgCategory(cat.value)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                        progCategory === cat.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:bg-secondary/50 text-muted-foreground"
                      }`}
                    >
                      {t(`aiCoach.cat_${cat.value}`)}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <ProgressChart entries={progress} category={progCategory} />
            </CardContent>
          </Card>

          {/* Log form */}
          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg">{t("aiCoach.logEntry")}</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PROGRESS_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setProgCategory(cat.value)}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      progCategory === cat.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-secondary/50"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {t("aiCoach.valueLabel")} ({PROGRESS_CATEGORIES.find((c) => c.value === progCategory)?.unit})
                </label>
                <Input type="number" step="0.1" value={progValue} onChange={(e) => setProgValue(e.target.value)} placeholder="0" className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("aiCoach.notesOptional")}</label>
                <Textarea value={progNotes} onChange={(e) => setProgNotes(e.target.value)} placeholder={t("myCoach.notesPlaceholder")} rows={2} className="mt-1" />
              </div>
              <Button className="w-full" disabled={!progValue || logProgress.isPending} onClick={() => logProgress.mutate()}>
                {logProgress.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("aiCoach.logEntryBtn")}
              </Button>
            </CardContent>
          </Card>

          {/* Recent entries */}
          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">{t("aiCoach.recentEntries")}</h3>
            {progress.slice(0, 15).length > 0 ? (
              <div className="space-y-2">
                {progress.slice(0, 15).map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3 rounded-lg bg-card border border-border">
                    <div>
                      <span className="font-medium text-sm capitalize">{p.category.replace(/_/g, " ")}</span>
                      {p.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{p.notes}</p>}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-primary">{p.value} <span className="text-xs font-normal text-muted-foreground">{p.unit}</span></span>
                      <p className="text-xs text-muted-foreground">{new Date(p.recordedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">{t("aiCoach.noEntries")}</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
