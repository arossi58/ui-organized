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

/** Visits a month by where they came from: four sources whose mix shifts through the year. */
export const TRAFFIC = MONTHS.map((month, i) => ({
  month,
  search: Math.round(5_200 + i * 120 + Math.sin(i / 2) * 600),
  social: Math.round(1_400 + Math.max(0, 6 - Math.abs(i - 6)) * 520),
  email: Math.round(2_100 + Math.cos(i / 1.8) * 700),
  referral: Math.round(900 + i * 210),
}));

export const TRAFFIC_SERIES = [
  { key: "search", label: "Search" },
  { key: "social", label: "Social" },
  { key: "email", label: "Email" },
  { key: "referral", label: "Referral" },
];

/** Survey answers, as shares of each question's respondents, from one end of the scale to the other. */
export const SURVEY = [
  { question: "Setup was easy", sd: 0.04, d: 0.09, n: 0.14, a: 0.41, sa: 0.32 },
  { question: "The docs answered my questions", sd: 0.06, d: 0.15, n: 0.22, a: 0.38, sa: 0.19 },
  { question: "Theming fit our brand", sd: 0.03, d: 0.07, n: 0.18, a: 0.36, sa: 0.36 },
  { question: "Upgrades went smoothly", sd: 0.11, d: 0.21, n: 0.25, a: 0.3, sa: 0.13 },
];

export const SURVEY_SERIES = [
  { key: "sd", label: "Strongly disagree" },
  { key: "d", label: "Disagree" },
  { key: "n", label: "Neutral" },
  { key: "a", label: "Agree" },
  { key: "sa", label: "Strongly agree" },
];

export const SHARE = { style: "percent" } as const;
