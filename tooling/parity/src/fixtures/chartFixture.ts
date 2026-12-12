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
 * Visits by day and time of day, as a heatmap's cells: Tuesday evening has no
 * row and Wednesday morning no number, so two cells are missing.
 */
export const DAY_VISITS = [
  { day: "Mon", slot: "Morning", visits: 120 },
  { day: "Mon", slot: "Afternoon", visits: 64 },
  { day: "Mon", slot: "Evening", visits: 210 },
  { day: "Tue", slot: "Morning", visits: 96 },
  { day: "Tue", slot: "Afternoon", visits: 58 },
  { day: "Wed", slot: "Morning", visits: null },
  { day: "Wed", slot: "Afternoon", visits: 71 },
  { day: "Wed", slot: "Evening", visits: 188 },
];

/** Change against last year by region and quarter, signed, as a diverging heatmap's cells. */
export const REGION_CHANGE = [
  { region: "North", quarter: "Q1", change: 0.12 },
  { region: "North", quarter: "Q2", change: -0.04 },
  { region: "South", quarter: "Q1", change: -0.2 },
  { region: "South", quarter: "Q2", change: 0.03 },
];

const march = (day: number) => new Date(2026, 2, day).getTime();

/**
 * A release plan in March, as epoch ms: overlapping tasks by team, a
 * milestone that ends as it starts, and a task with no start yet.
 */
export const TASKS = [
  { task: "Research", team: "Design", start: march(2), end: march(6) },
  { task: "Designs", team: "Design", start: march(5), end: march(13) },
  { task: "Build", team: "Engineering", start: march(9), end: march(24) },
  { task: "Beta", team: "Engineering", start: march(24), end: march(24) },
  { task: "Launch notes", team: "Marketing", start: null, end: march(27) },
];
/** A "Today" line and a freeze band across the plan. */
export const PLAN_REFERENCES = [
  { label: "Today", value: march(12) },
  { label: "Freeze", from: march(20), to: march(24) },
];
