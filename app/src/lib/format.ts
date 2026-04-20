export function formatCurrencyCents(cents: number, currency = "USD") {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatNumber(n: number) {
  try {
    return new Intl.NumberFormat("en-US").format(n);
  } catch {
    return String(n);
  }
}

export function formatDateShort(input: string | Date) {
  const d = input instanceof Date ? input : new Date(input);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
