"use client";

import { useMemo } from "react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { formatCurrency } from "@/lib/currencies";

/**
 * Hook to convert and format prices using real-time rates from the database.
 * Defaults to converting from USD to the user's selected currency.
 */
export function usePrice(
  amountUsd: number | string | null | undefined,
  targetCurrency?: string, // Optional: if provided, overrides the selected currency
  fromCurrency: string = "USD"
) {
  const { rates, selectedCurrency } = useCurrency();

  // Use the override if provided, otherwise the user's selected currency
  const finalTargetCurrency = targetCurrency || selectedCurrency;

  const formattedPrice = useMemo(() => {
    if (amountUsd === null || amountUsd === undefined) return "";
    
    const amount = typeof amountUsd === "string" ? parseFloat(amountUsd) : amountUsd;
    if (isNaN(amount)) return "";

    const fromRate = rates[fromCurrency] || 1;
    const toRate = rates[finalTargetCurrency] || 1;

    // Convert: fromCurrency → USD → toCurrency
    const inUsd = amount / fromRate;
    const converted = inUsd * toRate;

    return formatCurrency(converted, finalTargetCurrency);
  }, [amountUsd, finalTargetCurrency, fromCurrency, rates]);

  return formattedPrice;
}
