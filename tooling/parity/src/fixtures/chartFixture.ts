/** Fixed chart data for the parity cases and browser scenarios: JSON, so it reaches every library unchanged. */
export const MONTHS = [
  { month: "Jan", revenue: 120, costs: 80, refunds: 9 },
  { month: "Feb", revenue: 140, costs: 85, refunds: 12 },
  { month: "Mar", revenue: 135, costs: 90, refunds: 8 },
  { month: "Apr", revenue: 160, costs: 95, refunds: 11 },
];

export const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "costs", label: "Costs" },
  { key: "refunds", label: "Refunds" },
];

export const CHANNELS = [
  { channel: "Search", visits: 52 },
  { channel: "Direct", visits: 27 },
  { channel: "Referral", visits: 21 },
];

export const COUNTRIES = [
  "United States",
  "India",
  "Germany",
  "United Kingdom",
  "Brazil",
  "Japan",
  "France",
  "Canada",
  "Spain",
  "Mexico",
].map((country, i) => ({ country, visits: 40 - i * 4 }));

export const XY = {
  label: "Revenue by month",
  data: MONTHS,
  index: "month",
  series: SERIES,
  locale: "en-US",
};

/** A target, a band and a launch month: every kind of reference, each a footnote under the table. */
export const REFERENCES = [
  { label: "Target", value: 150 },
  { label: "Normal costs", from: 80, to: 95 },
  { label: "Launch", axis: "index", value: "Mar" },
];

/** The months, with a range around revenue from February on: January has none. */
export const BANDED = MONTHS.map((m, i) => ({
  ...m,
  low: i === 0 ? null : m.revenue - 10 * i,
  high: i === 0 ? null : m.revenue + 10 * i,
}));

/** A range around revenue, named, read from `BANDED`. */
export const BANDS = [{ series: "revenue", lower: "low", upper: "high", label: "80% interval" }];

/** Campaigns: spend against revenue, sized by orders, grouped by channel; one with no revenue. */
export const CAMPAIGNS = [
  { campaign: "Spring sale", channel: "Search", spend: 1200, revenue: 4800, orders: 160 },
  { campaign: "Seed swap", channel: "Social", spend: 400, revenue: 900, orders: 40 },
  { campaign: "Herb kits", channel: "Search", spend: 2600, revenue: 7100, orders: 250 },
  { campaign: "Newsletter", channel: "Email", spend: 150, revenue: 2100, orders: 90 },
  { campaign: "Gift cards", channel: "Social", spend: 900, revenue: null, orders: 10 },
];

/** Stores' scores last year and this: a dot chart's rows. Cardiff has no score yet this year. */
export const STORES = [
  { store: "Leeds", last: 42, now: 58 },
  { store: "Bristol", last: 61, now: 55 },
  { store: "Glasgow", last: 35, now: 49 },
  { store: "Cardiff", last: 50, now: null },
];

export const STORE_SERIES = [
  { key: "last", label: "Last year" },
  { key: "now", label: "This year" },
];

/** A quarter's statement as a waterfall's steps: revenue, two costs, other income and two subtotals. */
export const STATEMENT = [
  { line: "Revenue", amount: 520 },
  { line: "Cost of goods", amount: -210 },
  { line: "Gross profit", subtotal: true },
  { line: "Marketing", amount: -90 },
  { line: "Other income", amount: 30 },
  { line: "Operating profit", subtotal: true },
];

/** A month's cash from an opening balance of its own to the closing one, which falls below 0. */
export const CASH = [
  { item: "Opening", amount: 100, balance: true },
  { item: "Payments", amount: 60 },
  { item: "Payroll", amount: -150 },
  { item: "Rent", amount: -40 },
  { item: "Closing", balance: true },
];

/** A sign-up funnel's stages, each fewer than the one before. */
export const SIGNUPS = [
  { stage: "Visited", people: 12_000 },
  { stage: "Signed up", people: 4_800 },
  { stage: "Started a trial", people: 1_800 },
  { stage: "Paid", people: 540 },
];

/** The months as a composed chart: revenue in bars, costs as a line, refunds against a right axis. */
export const COMPOSED_SERIES = [
  { key: "revenue", label: "Revenue", type: "bar" },
  { key: "costs", label: "Costs", type: "line" },
  { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
];

/**
 * Forty orders' values, on the web and in the shop: written out, so the bins,
 * the densities and the steps are the same in every library and every run.
 */
export const ORDER_VALUES = [
  12, 18, 22, 25, 27, 31, 33, 34, 36, 38, 41, 42, 44, 47, 49, 52, 55, 58, 63, 71, 24, 35, 46, 53,
  57, 61, 64, 66, 69, 72, 74, 77, 81, 85, 88, 93, 99, 104, 118, 136,
].map((value, i) => ({ value, channel: i < 20 ? "Web" : "Shop" }));

/**
 * 1,200 deliveries, for a hexbin: how far each went and how long it took.
 * Seeded, with integer steps only and no exp or log, so every library and
 * every engine counts the same points into the same hexagons.
 */
export const DELIVERIES = (() => {
  let seed = 0xde11;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    let sum = -6;
    for (let i = 0; i < 12; i++) sum += random();
    return sum;
  };
  return Array.from({ length: 1200 }, (_, i) => {
    const far = Math.max(-1.8, normal());
    const km = Math.round((0.8 + 2.6 * (1 + 0.42 * far) ** 2) * 10) / 10;
    const rush = i % 4 === 0 ? 18 : 0;
    return { km, minutes: Math.round(10 + 3.4 * km + rush + 3 * normal()) };
  });
})();
