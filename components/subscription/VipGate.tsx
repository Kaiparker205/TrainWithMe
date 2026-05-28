"use client";

import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Crown, Lock, Loader2, Star } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { usePlans } from "@/hooks/usePlans";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTranslation } from "react-i18next";

interface VipGateProps {
  children: React.ReactNode;
  featureName?: string;
  description?: string;
}

export const VipGate = ({
  featureName = "This feature",
  description = "Upgrade to VIP Membership to unlock this exclusive feature.",
  children,
}: VipGateProps) => {
  const { t } = useTranslation();
  const { data: profile, isLoading } = useProfile();
  const { data: plans } = usePlans();
  const { rates, selectedCurrency } = useCurrency();
  const { toast } = useToast();
  const [purchasing, setPurchasing] = useState(false);

  const vipPlan = plans?.find((p) => p.slug === "vip");

  const formatPrice = (usdAmount: number) => {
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-400" />
      </div>
    );
  }

  if (!profile?.isVip) {
    const handlePurchase = async () => {
      if (!vipPlan?.stripePriceIdMonthly) return;
      setPurchasing(true);
      try {
        const res = await fetch("/api/subscription/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ priceId: vipPlan.stripePriceIdMonthly, mode: "subscription" }),
        });
        if (!res.ok) throw new Error("Checkout failed");
        const data = await res.json();
        if (data?.url) window.open(data.url, "_blank");
      } catch {
        toast({ title: "Error", description: "Failed to start checkout. Please try again.", variant: "destructive" });
      } finally {
        setPurchasing(false);
      }
    };

    return (
      <div className="flex items-center justify-center py-12">
        <Card className="bg-gradient-to-br from-yellow-500/10 to-amber-500/5 border-yellow-500/40 max-w-md w-full">
          <CardContent className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400/30 to-amber-500/20 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8 text-yellow-400" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Crown className="w-5 h-5 text-yellow-400" />
                <span className="text-xs font-semibold uppercase tracking-widest text-yellow-400">
                  {t("vip.exclusive", "VIP Exclusive")}
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground">
                {featureName} {t("vip.isVipOnly", "is VIP Only")}
              </h2>
              <p className="text-muted-foreground text-sm">{description}</p>
            </div>

            {/* Feature teaser from DB */}
            {vipPlan && vipPlan.features.length > 0 && (
              <div className="text-start rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-4 space-y-2">
                {vipPlan.features.slice(0, 4).map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Star className="w-3 h-3 text-yellow-400 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="text-3xl font-bold text-yellow-400 mb-1">
                {vipPlan ? formatPrice(vipPlan.monthlyPriceUsd) : "..."}
                <span className="text-base font-normal text-muted-foreground">
                  /{t("pricing.perMonth", "month")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                {t("vip.cancelAnytime", "Cancel anytime")}
              </p>
              <Button
                className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-500 hover:to-amber-600 text-black font-bold"
                onClick={handlePurchase}
                disabled={purchasing || !vipPlan}
              >
                {purchasing
                  ? <Loader2 className="w-4 h-4 me-2 animate-spin" />
                  : <Crown className="w-4 h-4 me-2" />}
                {vipPlan?.cta ?? t("vip.becomeVip", "Become VIP")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};
