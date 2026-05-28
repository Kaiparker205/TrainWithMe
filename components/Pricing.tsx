"use client";
import { useState } from "react";
import { Check, Crown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useCurrency } from "@/contexts/CurrencyContext";
import { usePlans, type PlanData } from "@/hooks/usePlans";

const SLUG_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  vip: Crown,
};

const Pricing = () => {
  const { t } = useTranslation();
  const [isYearly, setIsYearly] = useState(false);
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const { data: plans, isLoading } = usePlans();

  // Only show the 3 main plans (not verified_badge) in the public pricing section
  const pricingPlans = plans?.filter((p) => p.slug !== "verified_badge") ?? [];

  return (
    <section id="pricing" className="relative py-24 overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img
          src="/assets/images/hero-athlete.jpg"
          alt="Athletes training in different sports"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-background/85 backdrop-blur-sm" />
      </div>

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`text-center mb-16 transition-all duration-700 ${
            headerVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4">
            {t("pricing.title")}
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
            {t("pricing.subtitle")}
          </p>

          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-4 bg-card border border-border rounded-full px-2 py-2">
            <button
              onClick={() => setIsYearly(false)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                !isYearly
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("pricing.monthly")}
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 flex items-center gap-2 ${
                isYearly
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("pricing.yearly")}
              <span className="text-[10px] font-bold bg-primary-foreground/20 px-2 py-0.5 rounded-full">
                -20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto pt-4">
            {pricingPlans.map((plan, index) => (
              <PricingCard key={plan.id} plan={plan} index={index} isYearly={isYearly} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

const PricingCard = ({ plan, index, isYearly }: { plan: PlanData; index: number; isYearly: boolean }) => {
  const { t } = useTranslation();
  const { ref, isVisible } = useScrollAnimation(0.1);
  const { rates, selectedCurrency } = useCurrency();

  const Icon = SLUG_ICONS[plan.slug];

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

  const monthlyEquivalent = plan.monthlyPriceUsd === 0
    ? 0
    : isYearly
      ? plan.yearlyPriceUsd / 12
      : plan.monthlyPriceUsd;

  const price = formatPrice(monthlyEquivalent);

  const periodLabel = plan.monthlyPriceUsd === 0
    ? t("pricing.forever")
    : t("pricing.perMonth");

  const yearlyTotal = plan.monthlyPriceUsd > 0 && isYearly
    ? formatPrice(plan.yearlyPriceUsd)
    : null;

  const monthlySavings = plan.monthlyPriceUsd > 0 && isYearly
    ? Math.round((1 - plan.yearlyPriceUsd / (plan.monthlyPriceUsd * 12)) * 100)
    : 0;

  return (
    <div
      ref={ref}
      className={`relative overflow-visible bg-card rounded-lg p-8 card-hover transition-all duration-600 ${
        plan.isPopular ? "border-gradient" : "border border-border"
      } ${isVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-12 scale-95"}`}
      style={{ transitionDelay: `${index * 150}ms` }}
    >
      {plan.isPopular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="bg-primary text-primary-foreground text-sm font-semibold px-4 py-1 rounded-full animate-pulse-glow">
            {t("pricing.mostPopular")}
          </span>
        </div>
      )}

      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-2 mb-4">
          {Icon && <Icon className="w-5 h-5 text-yellow-500" />}
          <h3 className="text-xl font-heading font-semibold text-foreground">
            {plan.name}
          </h3>
        </div>
        <div className="flex items-baseline justify-center gap-2 flex-wrap">
          {isYearly && plan.monthlyPriceUsd > 0 && (
            <span className="text-xl text-muted-foreground line-through">
              {formatPrice(plan.monthlyPriceUsd)}
            </span>
          )}
          <span className="text-4xl font-heading font-bold text-foreground">
            {price}
          </span>
          {periodLabel && (
            <span className="text-muted-foreground text-sm">
              /{periodLabel}
            </span>
          )}
        </div>

        {yearlyTotal && (
          <p className="text-xs text-muted-foreground mt-1">
            {t("pricing.billedAnnually", { total: yearlyTotal })}
          </p>
        )}

        {monthlySavings > 0 && (
          <span className="inline-block mt-2 text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
            {t("pricing.saveYearly", { percent: monthlySavings })}
          </span>
        )}
      </div>

      <ul className="space-y-4 mb-8">
        {plan.features.map((feature: string, fIdx: number) => (
          <li
            key={fIdx}
            className={`flex items-start gap-3 transition-all duration-300 ${
              isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"
            }`}
            style={{ transitionDelay: `${index * 150 + fIdx * 60}ms` }}
          >
            <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Check className="w-3 h-3 text-primary" />
            </div>
            <span className="text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>

      <Link href={plan.link}>
        <Button
          className={`w-full font-semibold hover-scale ${
            plan.isPopular
              ? "bg-primary hover:bg-primary/90 text-primary-foreground"
              : "bg-muted hover:bg-muted/80 text-foreground"
          }`}
        >
          {plan.cta}
        </Button>
      </Link>
    </div>
  );
};

export default Pricing;
