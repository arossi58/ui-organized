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

/** Two releases scored out of 5 on five measures: a radar's spokes. */
export const SCORES = [
  { measure: "Speed", v1: 3.5, v2: 4.5 },
  { measure: "Reliability", v1: 4, v2: 4.2 },
  { measure: "Ease of use", v1: 3, v2: 4 },
  { measure: "Docs", v1: 2.5, v2: 4 },
  { measure: "Support", v1: 4.5, v2: 3.5 },
];

export const SCORE_SERIES = [
  { key: "v1", label: "Version 1" },
  { key: "v2", label: "Version 2" },
];

/** Orders in each quarter of the day, on the web and in the app: a radial chart's dial. */
export const DAY_ORDERS = [
  { part: "Night", web: 12, app: 8 },
  { part: "Morning", web: 46, app: 31 },
  { part: "Afternoon", web: 58, app: 44 },
  { part: "Evening", web: 37, app: 52 },
  { part: "Late", web: 21, app: 27 },
  { part: "Small hours", web: 6, app: 9 },
];

export const DAY_ORDER_SERIES = [
  { key: "web", label: "Web" },
  { key: "app", label: "App" },
];

/** A team's day, each goal against its own target: a gauge's rings. */
export const GOALS = [
  { goal: "Packed", done: 412, target: 500 },
  { goal: "Closed", done: 38, target: 45 },
  { goal: "Answered", done: 9, target: 12 },
];
