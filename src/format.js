export const CURRENCIES = {
  INR: { locale: "en-IN", symbol: "₹", name: "Indian Rupee", sliderMax: 20000000, sliderStep: 10000, scale: 1 },
  USD: { locale: "en-US", symbol: "$", name: "US Dollar", sliderMax: 2000000, sliderStep: 5000, scale: 0.012 },
  EUR: { locale: "en-IE", symbol: "€", name: "Euro", sliderMax: 2000000, sliderStep: 5000, scale: 0.011 },
  GBP: { locale: "en-GB", symbol: "£", name: "Pound Sterling", sliderMax: 1500000, sliderStep: 5000, scale: 0.0095 },
};

export function money(n, currency, { compact = false } = {}) {
  const c = CURRENCIES[currency];
  return new Intl.NumberFormat(c.locale, {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 2,
  }).format(n);
}

export function formatDuration(months) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [];
  if (y) parts.push(`${y} yr${y > 1 ? "s" : ""}`);
  if (m) parts.push(`${m} mo`);
  return parts.join(" ") || "0 mo";
}

export const monthYear = (d) => d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
