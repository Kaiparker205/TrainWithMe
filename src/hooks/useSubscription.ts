import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { usePlans } from "@/hooks/usePlans";

export interface SubscriptionStatus {
  subscribed: boolean;
  productId: string | null;
  planName: string | null;
  subscriptionEnd: string | null;
}

export const useSubscription = () => {
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const { data: plans } = usePlans();

  const query = useQuery({
    queryKey: ["subscription"],
    queryFn: async (): Promise<SubscriptionStatus> => {
      const response = await fetch("/api/subscription/check");
      if (!response.ok) {
        return { subscribed: false, productId: null, planName: null, subscriptionEnd: null };
      }

      const data = await response.json();
      setLastChecked(new Date());

      return {
        subscribed: data.subscribed || false,
        productId: data.product_id || null,
        planName: data.plan_name || null,
        subscriptionEnd: data.subscription_end || null,
      };
    },
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  });

  const checkoutPlan = async (slug: string) => {
    const plan = plans?.find((p) => p.slug === slug);
    const priceId = plan?.stripePriceIdMonthly;
    if (!priceId) throw new Error(`No price ID found for plan "${slug}"`);

    const response = await fetch("/api/subscription/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceId, mode: plan?.stripeMode ?? "subscription" }),
    });

    if (!response.ok) throw new Error("Checkout failed");
    const data = await response.json();
    if (data?.url) window.open(data.url, "_blank");
  };

  // Backward-compatible alias
  const checkoutPro = () => checkoutPlan("pro");

  const openCustomerPortal = async () => {
    const response = await fetch("/api/subscription/portal", { method: "POST" });
    if (!response.ok) throw new Error("Unable to open portal");
    const data = await response.json();
    if (data?.url) window.open(data.url, "_blank");
  };

  const purchaseCoachPlan = async (coachId: string, planId: string, amount: number, planTitle: string) => {
    const response = await fetch("/api/subscription/coach-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coachId, planId, amount, planTitle }),
    });
    if (!response.ok) throw new Error("Payment failed");
    const data = await response.json();
    if (data?.url) window.open(data.url, "_blank");
  };

  return {
    ...query,
    checkoutPlan,
    checkoutPro,
    openCustomerPortal,
    purchaseCoachPlan,
    lastChecked,
    isPro: query.data?.subscribed || false,
    plans,
  };
};
