import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export interface CodeOption {
  type: string;
  englishDescription: string;
  frenchDescription: string;
  arabicDescription: string;
  order: number | null;
}

/** Fetch exploitable codes for a category and return them as `{ value, label }` pairs. */
export function useCodeOptions(category: string) {
  const { i18n } = useTranslation();

  const query = useQuery<CodeOption[]>({
    queryKey: ["codes", category],
    queryFn: async () => {
      const res = await fetch(`/api/codes?category=${category}&exploitable=true`);
      if (!res.ok) throw new Error("Failed to fetch codes");
      return res.json();
    },
    staleTime: 5 * 60 * 1000, // codes rarely change — cache 5 min
  });

  const options = (query.data ?? []).map((c) => ({
    value: c.type,
    label:
      i18n.language === "ar"
        ? c.arabicDescription
        : i18n.language === "fr"
        ? c.frenchDescription
        : c.englishDescription,
  }));

  return { ...query, options };
}
