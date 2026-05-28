/**
 * Formats a number as a currency string.
 * This is a pure utility for formatting and doesn't store any rates.
 */
export function formatCurrency(
  amount: number,
  currency: string = "MAD",
  locale: string = "fr-MA"
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch (e) {
    // Fallback if locale or currency code is invalid
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * Pure helper to convert between currencies given a rates map.
 */
export function convertCurrency(
  amount: number,
  from: string,
  to: string,
  rates: Record<string, number>
): number {
  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;

  // Convert: fromCurrency → USD → toCurrency
  const inUsd = amount / fromRate;
  return inUsd * toRate;
}
