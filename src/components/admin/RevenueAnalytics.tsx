"use client";

import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { DollarSign, CreditCard, TrendingUp, Wallet } from "lucide-react";
import { format } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RevenueData {
  activeSubscriptionCount: number;
  mrr: number;
  totalRevenue30d: number;
  totalAvailable: number;
  totalPending: number;
  successfulPayments: number;
  revenueTimeline: { date: string; amount: number }[];
}

// ─── Component ────────────────────────────────────────────────────────────────

export const RevenueAnalytics = () => {
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery<RevenueData>({
    queryKey: ["stripe-revenue"],
    queryFn: async () => {
      const res = await fetch("/api/admin/revenue", {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
      return res.json() as Promise<RevenueData>;
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          {t("admin.revenue.unableToLoad", "Unable to load revenue data. Make sure Stripe is configured.")}
        </CardContent>
      </Card>
    );
  }

  const formattedTimeline = data.revenueTimeline.map((d) => ({
    ...d,
    date: format(new Date(d.date), "MMM dd"),
  }));

  return (
    <div className="space-y-4">
      {/* Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border-emerald-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> {t("admin.revenue.mrr", "MRR")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-400">${data.mrr.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{t("admin.revenue.mrrDesc", "monthly recurring")}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <CreditCard className="w-3 h-3" /> {t("admin.revenue.subscriptions", "Subscriptions")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">{data.activeSubscriptionCount}</div>
            <p className="text-xs text-muted-foreground">{t("admin.revenue.active", "active")}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <DollarSign className="w-3 h-3" /> {t("admin.revenue.revenue30d", "Revenue (30d)")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-400">${data.totalRevenue30d.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{t("admin.revenue.payments", { count: data.successfulPayments, defaultValue: "{{count}} payments" })}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-violet-500/10 to-violet-600/5 border-violet-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Wallet className="w-3 h-3" /> {t("admin.revenue.balance", "Balance")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-violet-400">${data.totalAvailable.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{t("admin.revenue.pending", { amount: data.totalPending.toLocaleString(), defaultValue: "${{amount}} pending" })}</p>
          </CardContent>
        </Card>
      </div>

      {/* Timeline chart */}
      {formattedTimeline.length > 0 && (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              {t("admin.revenue.dailyTitle", "Daily Revenue (Last 30 Days)")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{ amount: { label: t("admin.revenue.amountLabel", "Revenue ($)"), color: "#22c55e" } }}
              className="h-[250px]"
            >
              <BarChart data={formattedTimeline}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `$${v}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="amount" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};