"use client";

import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Crown, Lock, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { usePlans } from "@/hooks/usePlans";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useTranslation } from "react-i18next";

interface ProGateProps {
  children: React.ReactNode;
  featureName?: string;
  description?: string;
}

export const ProGate = ({
  children,
  featureName = "This feature",
  description = "Upgrade to Pro Athlete to unlock this feature.",
}: ProGateProps) => {
  const { t } = useTranslation();
  const { isPro, isLoading, checkoutPro } = useSubscription();
  const { data: plans } = usePlans();
  const { rates, selectedCurrency } = useCurrency();
  const [checkingOut, setCheckingOut] = useState(false);

  const proPlan = plans?.find((p) => p.slug === "pro");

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
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isPro) {
    return (
      <div className="flex items-center justify-center py-12">
        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/5 border-yellow-500/30 max-w-md w-full">
          <CardContent className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8 text-yellow-500" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">
                {featureName} {t("pro.isProFeature", "is a Pro Feature")}
              </h2>
              <p className="text-muted-foreground text-sm">{description}</p>
            </div>

            <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-4">
              <div className="text-3xl font-bold text-yellow-400 mb-1">
                {proPlan ? formatPrice(proPlan.monthlyPriceUsd) : "..."}
                <span className="text-base font-normal text-muted-foreground">
                  /{t("pricing.perMonth", "month")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("pro.cancelAnytime", "Cancel anytime • Full access immediately")}
              </p>
            </div>

            <Button
              className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-black font-bold"
              onClick={async () => {
                setCheckingOut(true);
                try {
                  await checkoutPro();
                } catch {
                  toast.error(t("pro.checkoutFailed", "Failed to start checkout. Please try again."));
                } finally {
                  setCheckingOut(false);
                }
              }}
              disabled={checkingOut}
            >
              {checkingOut
                ? <Loader2 className="w-4 h-4 me-2 animate-spin" />
                : <Crown className="w-4 h-4 me-2" />}
              {proPlan?.cta ?? t("pro.upgrade", "Upgrade to Pro Athlete")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};
