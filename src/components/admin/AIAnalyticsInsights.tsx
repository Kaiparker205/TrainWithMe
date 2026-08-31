"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface AIResult {
  result: string;
  days: number;
  generatedAt: string;
}

export function AIAnalyticsInsights({ days }: { days: number }) {
  const { t } = useTranslation();
  const [question, setQuestion] = useState("");
  const [report, setReport] = useState<AIResult | null>(null);

  const generate = useMutation({
    mutationFn: async (): Promise<AIResult> => {
      const res = await fetch("/api/admin/analytics/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days, question: question.trim() || undefined }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
      return res.json();
    },
    onSuccess: (data) => setReport(data),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="bg-card border-border border-primary/30">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              {t("admin.aiInsights.title", "AI Analysis")}
            </CardTitle>
            <CardDescription>
              {t(
                "admin.aiInsights.desc",
                "Let the AI analyze the platform data and suggest actions. Uses the selected time range."
              )}
            </CardDescription>
          </div>
          <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
            {generate.isPending ? (
              <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-1.5" />
            )}
            {generate.isPending
              ? t("admin.aiInsights.generating", "Analyzing...")
              : report
              ? t("admin.aiInsights.regenerate", "Regenerate")
              : t("admin.aiInsights.generate", "Generate Analysis")}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          placeholder={t(
            "admin.aiInsights.questionPlaceholder",
            "Optional: ask a specific question (e.g. why did workouts drop last week?)"
          )}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !generate.isPending) generate.mutate();
          }}
        />

        {generate.isPending && (
          <div className="flex items-center gap-3 text-sm text-muted-foreground py-6 justify-center">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            {t("admin.aiInsights.working", "Crunching the numbers...")}
          </div>
        )}

        {!generate.isPending && report && (
          <div className="rounded-lg border border-border bg-secondary/20 p-4">
            <div className="prose prose-sm prose-invert max-w-none [&_h2]:text-primary [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_ul]:my-2 [&_li]:my-0.5 [&_p]:my-2 text-sm leading-relaxed">
              <ReactMarkdown>{report.result}</ReactMarkdown>
            </div>
            <p className="text-xs text-muted-foreground mt-4 pt-3 border-t border-border">
              {t("admin.aiInsights.basedOn", "Based on the last")} {report.days}{" "}
              {t("admin.aiInsights.daysOfData", "days of data")} —{" "}
              {new Date(report.generatedAt).toLocaleString()}
            </p>
          </div>
        )}

        {!generate.isPending && !report && (
          <p className="text-sm text-muted-foreground text-center py-6">
            {t(
              "admin.aiInsights.empty",
              'Click "Generate Analysis" to get an AI report on growth, engagement, risks and recommended actions.'
            )}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
