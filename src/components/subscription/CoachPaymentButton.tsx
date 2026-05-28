import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";
import { ShoppingCart, Loader2, Check } from "lucide-react";
import { toast } from "sonner";

import { usePrice } from "@/hooks/usePrice";

interface CoachPaymentButtonProps {
  coachId: string;
  planId: string;
  planTitle: string;
  price: number;
  isFree?: boolean;
}

export const CoachPaymentButton = ({
  coachId,
  planId,
  planTitle,
  price,
  isFree = false,
}: CoachPaymentButtonProps) => {
  const { t } = useTranslation();
  const { purchaseCoachPlan } = useSubscription();
  const [processing, setProcessing] = useState(false);
  const formattedPrice = usePrice(price);

  const handlePurchase = async () => {
    if (isFree) {
      toast.success(t("plans.addedToAccount", "Plan added to your account!"));
      return;
    }

    setProcessing(true);
    try {
      await purchaseCoachPlan(coachId, planId, price, planTitle);
    } catch (error: any) {
      toast.error(error.message || t("plans.failedToStart", "Failed to start payment"));
    } finally {
      setProcessing(false);
    }
  };

  if (isFree) {
    return (
      <Button variant="outline" className="w-full" onClick={handlePurchase}>
        <Check className="w-4 h-4 mr-2" />
        {t("plans.getFree", "Get Free Plan")}
      </Button>
    );
  }

  return (
    <Button
      className="w-full bg-gradient-to-r from-primary to-primary/80"
      onClick={handlePurchase}
      disabled={processing}
    >
      {processing ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <ShoppingCart className="w-4 h-4 mr-2" />
      )}
      {t("plans.purchase", "Purchase")} {formattedPrice}
    </Button>
  );
};

interface PlanPricingCardProps {
  plan: {
    id: string;
    title: string;
    description?: string | null;
    price?: number | null;
    isFree?: boolean | null;
    difficulty: string;
    durationWeeks: number;
    coachId: string;
  };
  coachName?: string;
}

export const PlanPricingCard = ({ plan, coachName }: PlanPricingCardProps) => {
  const { t } = useTranslation();
  const formattedPrice = usePrice(plan.price || 0);

  return (
    <Card className="bg-gradient-to-br from-secondary/50 to-background border-border hover:border-primary/50 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{plan.title}</CardTitle>
          {plan.isFree ? (
            <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50">
              {t("plans.free", "Free")}
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-primary/20 text-primary border-primary/50">
              {formattedPrice}
            </Badge>
          )}
        </div>
        {coachName && (
          <CardDescription>{t("plans.byCoach", "by {{coach}}", { coach: coachName })}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {plan.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {plan.description}
          </p>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary" className="text-xs capitalize">
            {t(`plans.difficulty.${plan.difficulty}`, plan.difficulty)}
          </Badge>
          <span>•</span>
          <span>{plan.durationWeeks} {t("plans.weeks", "weeks")}</span>
        </div>
        <CoachPaymentButton
          coachId={plan.coachId}
          planId={plan.id}
          planTitle={plan.title}
          price={plan.price || 0}
          isFree={plan.isFree || false}
        />
      </CardContent>
    </Card>
  );
};
