"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Crown, Shield, CheckCircle2, Zap, MessageCircle,
  Star, Ban, Loader2, Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { VipGate } from "@/components/subscription/VipGate";
import { usePlans, type PlanData } from "@/hooks/usePlans";
import { useCurrency } from "@/contexts/CurrencyContext";
import Pricing from "@/components/Pricing";
import { AIVipExecutiveSummary } from "@/components/subscription/AIVipExecutiveSummary";
import { AIVipProjection } from "@/components/subscription/AIVipProjection";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Profile {
  is_vip: boolean | null;
  is_verified: boolean | null;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

function useProfile() {
  return useQuery<Profile>({
    queryKey: ["profile"],
    queryFn: () => apiFetch<Profile>("/api/profile"),
  });
}

// ─── Price Display ────────────────────────────────────────────────────────────

const PlanPriceDisplay = ({ plan, suffix = "" }: { plan: PlanData; suffix?: string }) => {
  const { rates, selectedCurrency } = useCurrency();

  const formatPrice = (usdAmount: number) => {
    if (usdAmount === 0) return "0";
    const rate = rates[selectedCurrency] ?? 1;
    const converted = usdAmount * rate;
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: selectedCurrency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(converted);
    } catch {
      return `${selectedCurrency} ${converted.toFixed(2)}`;
    }
  };

  return (
    <div className="flex items-end gap-1 mt-4">
      <span className="text-3xl font-bold">{formatPrice(plan.monthlyPriceUsd)}</span>
      {suffix && <span className="text-muted-foreground">{suffix}</span>}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const VipSubscription = () => {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const { data: plans, isLoading: plansLoading } = usePlans();
  const { toast } = useToast();
  const [loadingVip, setLoadingVip] = useState(false);
  const [loadingBadge, setLoadingBadge] = useState(false);

  const vipPlan = plans?.find((p) => p.slug === "vip");
  const badgePlan = plans?.find((p) => p.slug === "verified_badge");

  const handlePurchase = async (
    plan: PlanData | undefined,
    setLoading: (v: boolean) => void
  ) => {
    if (!plan?.stripePriceIdMonthly) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ url: string }>("/api/subscription/checkout", {
        method: "POST",
        body: JSON.stringify({ priceId: plan.stripePriceIdMonthly, mode: plan.stripeMode }),
      });
      if (data?.url) window.open(data.url, "_blank");
    } catch (e: unknown) {
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (plansLoading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <div className="max-w-3xl space-y-8">
        <div>
          <h1 className="text-3xl font-heading font-bold flex items-center gap-2">
            <Crown className="w-8 h-8 text-yellow-400" /> {t("vip.title")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("vip.subtitle")}
          </p>
        </div>

        {profile?.is_vip && <AIVipExecutiveSummary userData={{ status: "Elite", tier: "VIP" }} />}

        {!profile?.is_vip && <AIVipProjection userData={{ level: 10, currentXp: 450 }} />}

        {/* VIP Card */}
        {vipPlan && (
          <Card className="bg-card border-border overflow-hidden relative">
            <div className="h-2 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="w-6 h-6 text-yellow-400" /> {vipPlan.name}
                {profile?.is_vip && (
                  <Badge className="bg-gradient-to-r from-yellow-400 to-amber-500 text-black ms-2">
                    {t("vip.active")}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <VipGate
                featureName="VIP Membership"
                description="Get exclusive VIP perks including a gold badge, priority messaging, 2x XP boost, and access to VIP-only training zones."
              >
                <div className="grid gap-3">
                  {vipPlan.features.map((feature) => (
                    <div key={feature} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-yellow-400/10 flex items-center justify-center">
                        <Check className="w-4 h-4 text-yellow-400" />
                      </div>
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-4 rounded-lg bg-yellow-400/10 border border-yellow-400/20 text-center">
                  <Crown className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                  <p className="font-semibold text-yellow-400">{t("vip.activeVipMessage", "You are a VIP Member! 👑")}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t("vip.activeVipPerks", "All VIP perks are active on your account.")}</p>
                </div>
                <PlanPriceDisplay plan={vipPlan} suffix={t("vip.perMonth")} />
              </VipGate>

              {profile?.is_vip && (
                <Button
                  disabled
                  className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-bold opacity-60"
                >
                  <Crown className="w-4 h-4 me-2" />
                  {t("vip.alreadyVip")}
                </Button>
              )}

              {!profile?.is_vip && (
                <Button
                  onClick={() => handlePurchase(vipPlan, setLoadingVip)}
                  disabled={loadingVip}
                  className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-bold"
                >
                  {loadingVip
                    ? <Loader2 className="w-4 h-4 animate-spin me-2" />
                    : <Crown className="w-4 h-4 me-2" />}
                  {vipPlan.cta ?? t("vip.joinVip", "Join VIP")}
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Verified Badge Card */}
        {badgePlan && (
          <Card className="bg-card border-border overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-blue-400 to-blue-600" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-6 h-6 text-blue-400" /> {badgePlan.name}
                {profile?.is_verified && (
                  <Badge className="bg-blue-500/20 text-blue-400 ms-2">{t("vip.active")}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3">
                {badgePlan.features.map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-400/10 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4 text-blue-400" />
                    </div>
                    <span className="text-sm">{feature}</span>
                  </div>
                ))}
              </div>
              <PlanPriceDisplay plan={badgePlan} suffix={t("vip.oneTime")} />
              <Button
                onClick={() => handlePurchase(badgePlan, setLoadingBadge)}
                disabled={loadingBadge || !!profile?.is_verified}
                className="w-full bg-gradient-to-r from-blue-400 to-blue-600 hover:from-blue-500 hover:to-blue-700 text-white font-bold"
              >
                {loadingBadge
                  ? <Loader2 className="w-4 h-4 animate-spin me-2" />
                  : <Shield className="w-4 h-4 me-2" />}
                {profile?.is_verified ? t("vip.alreadyVerified") : (badgePlan.cta ?? t("vip.getVerified"))}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* All Plans */}
      <Pricing />
    </div>
  );
};

export default VipSubscription;
