"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, TrendingUp, Trophy, Flame, Activity } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { ProGate } from "@/components/subscription/ProGate";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { AIProgressPredictor } from "@/components/progress/AIProgressPredictor";
import { AIPeriodizationRoadmap } from "@/components/progress/AIPeriodizationRoadmap";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProgressEntry {
  id: string;
  category: string;
  value: number;
  unit: string;
  notes: string | null;
  recordedAt: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

// Units and chart colors stay local — only labels come from the code table
const PROGRESS_META: Record<string, { unit: string; color: string }> = {
  weight:   { unit: "kg",    color: "#6366f1" },
  bodyfat:  { unit: "%",     color: "#f59e0b" },
  muscle:   { unit: "kg",    color: "#10b981" },
  calories: { unit: "kcal",  color: "#ef4444" },
  steps:    { unit: "steps", color: "#3b82f6" },
  pr:       { unit: "kg",    color: "#8b5cf6" },
};

// ─── API ──────────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

// ─── Chart ────────────────────────────────────────────────────────────────────

function ProgressChart({ entries, category }: { entries: ProgressEntry[]; category: string }) {
  const { t } = useTranslation();
  const cat = { ...(PROGRESS_META[category] ?? { unit: "", color: "#6366f1" }) };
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
      <div className="h-44 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground border border-dashed border-border rounded-xl">
        <TrendingUp className="w-8 h-8 opacity-20" />
        {data.length === 0
          ? t("progress.noDataYet")
          : t("progress.needMoreEntries")}
      </div>
    );
  }

  return (
    <div className="h-52">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${category}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={cat?.color ?? "#6366f1"} stopOpacity={0.35} />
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
          <Area
            type="monotone"
            dataKey="value"
            stroke={cat?.color ?? "#6366f1"}
            fill={`url(#grad-${category})`}
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const ProgressPage = () => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { options: progressMetricOptions } = useCodeOptions("PROGRESS_METRIC");
  // Merge labels from API with local units/colors
  const PROGRESS_CATEGORIES = progressMetricOptions.map((opt) => ({
    value: opt.value,
    label: opt.label,
    ...(PROGRESS_META[opt.value] ?? { unit: "", color: "#6366f1" }),
  }));

  const [activeCategory, setActiveCategory] = useState("weight");
  const [progValue, setProgValue] = useState("");
  const [progNotes, setProgNotes] = useState("");

  const { data: progress = [], isLoading } = useQuery<ProgressEntry[]>({
    queryKey: ["progress"],
    queryFn: () => apiFetch<ProgressEntry[]>("/api/progress"),
  });

  const logProgress = useMutation({
    mutationFn: () => {
      const cat = PROGRESS_CATEGORIES.find((c) => c.value === activeCategory)!;
      return apiFetch("/api/progress", {
        method: "POST",
        body: JSON.stringify({
          category: activeCategory,
          value: parseFloat(progValue),
          unit: cat.unit,
          notes: progNotes || null,
        }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["progress"] });
      toast({ title: t("progress.logSuccessTitle", "Progress logged!") });
      setProgValue("");
      setProgNotes("");
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // Summary stats — latest value per category
  const latestByCategory = PROGRESS_CATEGORIES.map((cat) => {
    const entries = progress.filter((e) => e.category === cat.value);
    const latest = entries.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
    return { ...cat, latest };
  }).filter((c) => c.latest);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">

      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
          <TrendingUp className="w-7 h-7 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-heading font-bold">{t("progress.title", "My Progress")}</h1>
          <p className="text-muted-foreground mt-0.5">{t("progress.subtitle", "Track your fitness journey and personal records.")}</p>
        </div>
      </div>

      <AIProgressPredictor progressData={progress} />

      <AIPeriodizationRoadmap userHistory={{ data: progress }} />

      {/* Summary stat chips */}
      {latestByCategory.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {latestByCategory.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              style={{ borderColor: activeCategory === cat.value ? cat.color : undefined, color: activeCategory === cat.value ? cat.color : undefined }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors
                ${activeCategory === cat.value ? "bg-transparent font-semibold" : "border-border text-muted-foreground hover:bg-secondary/50"}`}
            >
              <Activity className="w-3.5 h-3.5" />
              {cat.label}: <span className="font-bold">{cat.latest.value} {cat.unit}</span>
            </button>
          ))}
        </div>
      )}

      <ProGate
        featureName="Advanced Analytics"
        description="View your full progress history, personal records, body stats, and detailed trend analytics over time."
      >
        {/* Chart card */}
        <Card className="bg-card border-border shadow-premium">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                {t("progress.chart", "Progress Chart")}
              </CardTitle>
              <div className="flex flex-wrap gap-1.5">
                {PROGRESS_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setActiveCategory(cat.value)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                      activeCategory === cat.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-secondary/50 text-muted-foreground"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="h-52 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <ProgressChart entries={progress} category={activeCategory} />
            )}
          </CardContent>
        </Card>

        {/* Log entry card */}
        <Card className="bg-card border-border shadow-premium">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              {t("progress.logEntry", "Log Entry")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {/* Category grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PROGRESS_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setActiveCategory(cat.value)}
                  className={`px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    activeCategory === cat.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-secondary/50 text-muted-foreground"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Value */}
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("progress.valueLabel", "Value")} ({PROGRESS_CATEGORIES.find((c) => c.value === activeCategory)?.unit})
              </label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={progValue}
                onChange={(e) => setProgValue(e.target.value)}
                placeholder="0"
                className="mt-1 bg-secondary border-border"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("progress.notesLabel", "Notes")} ({t("progress.optional", "optional")})
              </label>
              <Textarea
                value={progNotes}
                onChange={(e) => setProgNotes(e.target.value)}
                placeholder={t("progress.notesPlaceholder", "How did it feel today?")}
                rows={2}
                className="mt-1 bg-secondary border-border"
              />
            </div>

            <Button
              className="w-full"
              disabled={!progValue || isNaN(parseFloat(progValue)) || logProgress.isPending}
              onClick={() => logProgress.mutate()}
            >
              {logProgress.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t("progress.saveEntry", "Log Entry")}
            </Button>
          </CardContent>
        </Card>

        {/* Recent entries */}
        <div className="space-y-2">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            {t("progress.recentEntries", "Recent Entries")}
          </h3>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-secondary/30 animate-pulse" />
              ))}
            </div>
          ) : progress.length > 0 ? (
            <div className="space-y-2">
              {progress.slice(0, 20).map((entry) => {
                const cat = PROGRESS_CATEGORIES.find((c) => c.value === entry.category);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-card border border-border hover:bg-secondary/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-2 h-8 rounded-full shrink-0"
                        style={{ background: cat?.color ?? "#6366f1" }}
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-sm capitalize">{cat?.label ?? entry.category.replace(/_/g, " ")}</p>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground mt-0.5 italic truncate">{entry.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p className="font-bold" style={{ color: cat?.color ?? "hsl(var(--primary))" }}>
                        {entry.value} <span className="text-xs font-normal text-muted-foreground">{entry.unit}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {entry.recordedAt ? format(new Date(entry.recordedAt), "MMM d, yyyy") : "—"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center border-2 border-dashed border-border rounded-xl space-y-3">
              <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground/20" />
              <p className="text-muted-foreground">{t("progress.noProgressTitle", "No progress logged yet")}</p>
              <p className="text-xs text-muted-foreground">{t("progress.noProgressDesc", "Start tracking your fitness journey today!")}</p>
            </div>
          )}
        </div>
      </ProGate>
    </div>
  );
};

export default ProgressPage;
