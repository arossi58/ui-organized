/** Shared, deterministic sample data for the chart stories. */
export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const REVENUE = MONTHS.map((month, i) => ({
  month,
  subscriptions: Math.round(18_000 + i * 1_400 + Math.sin(i / 1.7) * 2_200),
  services: Math.round(9_000 + i * 600 + Math.cos(i / 1.3) * 1_500),
  refunds: Math.round(1_600 + Math.sin(i) * 500),
}));

export const REVENUE_SERIES = [
  { key: "subscriptions", label: "Subscriptions" },
  { key: "services", label: "Services" },
  { key: "refunds", label: "Refunds" },
];

export const USD = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;

export const DAILY = Array.from({ length: 30 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 10, 1 + i)),
  visits: Math.round(1_200 + i * 18 + Math.sin(i / 2.5) * 160),
}));

export const CHANNELS = [
  { channel: "Organic search", visits: 4_820 },
  { channel: "Direct", visits: 3_140 },
  { channel: "Referral", visits: 1_610 },
  { channel: "Social", visits: 980 },
];

export const REGIONS = [
  { region: "North America", q3: 42, q4: 51 },
  { region: "Europe", q3: 35, q4: 38 },
  { region: "Asia Pacific", q3: 28, q4: 36 },
  { region: "Latin America", q3: 12, q4: 15 },
];

export const PROFIT = MONTHS.slice(0, 6).map((month, i) => ({
  month,
  product: [12, 9, 14, 6, 11, 15][i]!,
  ads: [3, -2, 4, -4, 2, 5][i]!,
}));
