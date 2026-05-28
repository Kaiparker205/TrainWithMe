import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";
import { usePlans } from "@/hooks/usePlans";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Crown, Check, Loader2, CreditCard } from "lucide-react";
import { toast } from "sonner";

export const SubscriptionCard = () => {
  const { t } = useTranslation();
  const { data: subscription, isPro, checkoutPro, openCustomerPortal, isLoading } = useSubscription();
  const { data: plans } = usePlans();
  const { rates, selectedCurrency } = useCurrency();
  const [checkingOut, setCheckingOut] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);

  const proPlan = plans?.find((p) => p.slug === "pro");

  const proPrice = (() => {
    if (!proPlan) return "...";
    const rate = rates[selectedCurrency] ?? 1;
    const converted = proPlan.monthlyPriceUsd * rate;
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency", currency: selectedCurrency,
        minimumFractionDigits: 0, maximumFractionDigits: 2,
      }).format(converted);
    } catch {
      return `${selectedCurrency} ${converted.toFixed(2)}`;
    }
  })();

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      await checkoutPro();
    } catch (error: any) {
      toast.error(error.message || t("subscription.checkoutError"));
    } finally {
      setCheckingOut(false);
    }
  };

  const handleManageSubscription = async () => {
    setOpeningPortal(true);
    try {
      await openCustomerPortal();
    } catch (error: any) {
      toast.error(error.message || t("subscription.portalError"));
    } finally {
      setOpeningPortal(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`bg-gradient-to-br ${isPro ? "from-yellow-500/10 to-orange-500/5 border-yellow-500/30" : "from-primary/10 to-primary/5 border-primary/20"}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className={`w-5 h-5 ${isPro ? "text-yellow-500" : "text-primary"}`} />
            <CardTitle>{isPro ? t("subscription.proPlan") : t("subscription.freePlan")}</CardTitle>
          </div>
          {isPro && (
            <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
              {t("subscription.active")}
            </Badge>
          )}
        </div>
        <CardDescription>
          {isPro
            ? t("subscription.renewsOn", { date: new Date(subscription?.subscriptionEnd || "").toLocaleDateString() })
            : t("subscription.upgradePremium")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isPro && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-lg font-bold">
              <span>{t("subscription.proPlan")}</span>
              <span className="text-primary">{proPrice}/{t("subscription.perMonth")}</span>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                {t("subscription.featurePlans")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                {t("subscription.featureAi")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                {t("subscription.featureCoach")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                {t("subscription.featureChallenges")}
              </li>
            </ul>
          </div>
        )}

        <div className="flex gap-2">
          {isPro ? (
            <Button
              variant="outline"
              className="w-full"
              onClick={handleManageSubscription}
              disabled={openingPortal}
            >
              {openingPortal ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CreditCard className="w-4 h-4 mr-2" />
              )}
              {t("subscription.manage")}
            </Button>
          ) : (
            <Button
              className="w-full bg-gradient-to-r from-primary to-primary/80"
              onClick={handleCheckout}
              disabled={checkingOut}
            >
              {checkingOut ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Crown className="w-4 h-4 mr-2" />
              )}
              {t("subscription.upgradePro")}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
