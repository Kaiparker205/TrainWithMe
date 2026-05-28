"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Clock, Users, Loader2 } from "lucide-react";
import { CoachPaymentButton } from "@/components/subscription/CoachPaymentButton";
import { useTranslation } from "react-i18next";
import { AIPlanIntelligence } from "@/components/plans/AIPlanIntelligence";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrainingPlan {
  id: string;
  title: string;
  description?: string | null;
  difficulty: string;
  duration_weeks: number;
  is_free?: boolean | null;
  price?: number | null;
  coach_id: string;
  created_at: string;
  profiles?: { name: string | null } | null;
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

const difficultyColors: Record<string, string> = {
  beginner: "bg-green-500/10 text-green-500",
  intermediate: "bg-yellow-500/10 text-yellow-500",
  advanced: "bg-red-500/10 text-red-500",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const TrainingPlans = () => {
  const { t } = useTranslation();
  const { data: plans, isLoading } = useQuery<TrainingPlan[]>({
    queryKey: ["public-training-plans"],
    queryFn: () => apiFetch<TrainingPlan[]>("/api/coach/plans"),
  });

  return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-heading font-bold">{t("plans.title", "Training Plans")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("plans.subtitle", "Discover structured training programs from expert coaches")}
          </p>
        </div>

        <AIPlanIntelligence userData={{ level: 10, rank: "Silver" }} />

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : plans && plans.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <Card key={plan.id} className="bg-card border-border card-hover">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <Badge className={difficultyColors[plan.difficulty] ?? "bg-secondary"}>
                      {t(`plans.difficulty.${plan.difficulty}`, plan.difficulty)}
                    </Badge>
                    {plan.is_free ? (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                        {t("plans.free", "Free")}
                      </Badge>
                    ) : (
                      <Badge className="bg-primary/20 text-primary border-primary/50">
                        ${plan.price ?? 0}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="font-heading text-lg mt-2">{plan.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {plan.description && (
                    <p className="text-muted-foreground text-sm line-clamp-2">
                      {plan.description}
                    </p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {plan.duration_weeks} {t("plans.weeks", "weeks")}
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {plan.profiles?.name ?? t("plans.coachFallback", "Coach")}
                    </div>
                  </div>

                  <CoachPaymentButton
                    coachId={plan.coach_id}
                    planId={plan.id}
                    planTitle={plan.title}
                    price={plan.price ?? 0}
                    isFree={plan.is_free ?? false}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-card border-border">
            <CardContent className="py-12 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">{t("plans.noPlansTitle", "No Plans Available Yet")}</h3>
              <p className="text-muted-foreground">
                {t("plans.noPlansDesc", "Our coaches are preparing amazing training programs for you!")}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
  );
};

export default TrainingPlans;
