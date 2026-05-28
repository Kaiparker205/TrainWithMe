import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export interface PlanData {
  id: string;
  slug: string;
  name: string;
  monthlyPriceUsd: number;
  yearlyPriceUsd: number;
  stripeProductId: string | null;
  stripePriceIdMonthly: string | null;
  stripePriceIdYearly: string | null;
  stripeMode: string;
  isPopular: boolean;
  order: number;
  link: string;
  cta: string | null;
  features: string[];
}

function langCode(i18nLang: string): string {
  if (i18nLang.startsWith("ar")) return "ar";
  if (i18nLang.startsWith("fr")) return "fr";
  return "eng";
}

export function usePlans() {
  const { i18n } = useTranslation();
  const lang = langCode(i18n.language);

  return useQuery<PlanData[]>({
    queryKey: ["plans", lang],
    queryFn: () => fetch(`/api/plans?lang=${lang}`).then((r) => r.json()),
    staleTime: 1000 * 60 * 10,
  });
}
