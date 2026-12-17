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

/**
 * A fortnight's prices as candles: rises, falls, an unchanged day and a day
 * missing its high, which has no candle. Days are names: a candlestick spaces
 * its candles evenly, whatever the index holds.
 */
export const PRICES = [
  { day: "Mar 2", open: 182.4, high: 186.72, low: 182, close: 184.72 },
  { day: "Mar 3", open: 185.5, high: 189.81, low: 184.06, close: 189.12 },
  { day: "Mar 4", open: 188.34, high: 190.49, low: 186.55, close: 188.34 },
  { day: "Mar 5", open: 188.56, high: 189.63, low: 184.43, close: 185.64 },
  { day: "Mar 6", open: 186.41, high: null, low: 184.52, close: 185.23 },
  { day: "Mar 9", open: 184.44, high: 188.72, low: 182.81, close: 187.32 },
  { day: "Mar 10", open: 187.35, high: 192.23, low: 185.63, close: 190.66 },
  { day: "Mar 11", open: 191.42, high: 193.1, low: 189.97, close: 190.9 },
  { day: "Mar 12", open: 190.1, high: 191.37, low: 186.09, close: 187.1 },
  { day: "Mar 13", open: 187.15, high: 189.03, low: 184.91, close: 186.66 },
];

/** The months as a composed chart: revenue in bars, costs as a line, refunds against a right axis. */
export const COMPOSED_SERIES = [
  { key: "revenue", label: "Revenue", type: "bar" },
  { key: "costs", label: "Costs", type: "line" },
  { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
];

/** Minutes a ticket waited for a reply, by weekday: Monday has one long wait past its whisker. */
export const WAITS = [
  ...[12, 14, 15, 15, 16, 18, 19, 21, 22, 48].map((minutes) => ({ day: "Mon", minutes })),
  ...[8, 9, 11, 12, 12, 13, 15, 16].map((minutes) => ({ day: "Tue", minutes })),
  ...[20, 22, 25, 27, 30, 31, 33, 35, 38].map((minutes) => ({ day: "Wed", minutes })),
];

/** A box from (west, south) to (east, north), clockwise, as d3-geo reads an outer ring. */
const box = (w: number, s: number, e: number, n: number) => [
  [w, s],
  [w, n],
  [e, n],
  [e, s],
  [w, s],
];

/** Four regions as TopoJSON, small enough to compare whole: three near 0°, one on the far side. */
export const MAP_TOPOLOGY = {
  type: "Topology",
  objects: {
    regions: {
      type: "GeometryCollection",
      geometries: [
        { type: "Polygon", id: "N", properties: { name: "North" }, arcs: [[0]] },
        { type: "Polygon", id: "E", properties: { name: "East" }, arcs: [[1]] },
        { type: "Polygon", id: "S", properties: { name: "South" }, arcs: [[2]] },
        { type: "Polygon", id: "F", properties: { name: "Far" }, arcs: [[3]] },
      ],
    },
  },
  arcs: [box(-20, 10, 0, 30), box(0, 0, 25, 20), box(-25, -30, 5, 0), box(150, -10, 175, 15)],
};

/** A value per region, one region named by no shape. */
export const REGION_VISITS = [
  { region: "N", visits: 120 },
  { region: "E", visits: 480 },
  { region: "S", visits: 260 },
  { region: "Nowhere", visits: 90 },
];

/** Places with a value, a bearing, and a name. */
export const MAP_PLACES = [
  { place: "Alpha", lon: -10, lat: 20, value: 40, toward: 45 },
  { place: "Beta", lon: 12, lat: 8, value: 10, toward: 180 },
  { place: "Gamma", lon: -12, lat: -15, value: 25, toward: 270 },
];

/** Where the routes' places are. */
export const MAP_STOPS = { Alpha: [-10, 20], Beta: [12, 8], Gamma: [-12, -15] };

/** Routes between those places. */
export const MAP_ROUTES = [
  { from: "Alpha", to: "Beta", trips: 30 },
  { from: "Beta", to: "Gamma", trips: 12 },
  { from: "Gamma", to: "Nowhere", trips: 5 },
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

/** A month's visits as flows: from where they came, through a page, to signing up or leaving. */
export const VISIT_FLOWS = [
  { from: "Search", to: "Home", visits: 420 },
  { from: "Search", to: "Pricing", visits: 180 },
  { from: "Social", to: "Home", visits: 210 },
  { from: "Social", to: "Blog", visits: 160 },
  { from: "Home", to: "Signed up", visits: 190 },
  { from: "Home", to: "Left", visits: 440 },
  { from: "Pricing", to: "Signed up", visits: 150 },
  { from: "Pricing", to: "Left", visits: 30 },
  { from: "Blog", to: "Left", visits: 160 },
];

/** Who works on a design system: each team, the team it reports to, and how many are on it. */
export const TEAM_TREE = [
  { team: "UI Organized" },
  { team: "Design", parent: "UI Organized" },
  { team: "Product design", parent: "Design", people: 4 },
  { team: "Brand", parent: "Design", people: 2 },
  { team: "Engineering", parent: "UI Organized" },
  { team: "Web", parent: "Engineering", people: 5 },
  { team: "Native", parent: "Engineering", people: 3 },
  { team: "Docs", parent: "UI Organized", people: 2 },
];

/** Who reviews whose work: eight people on four teams, and how many reviews. */
export const REVIEW_PEOPLE = [
  { name: "Vinny", team: "Design" },
  { name: "Tony", team: "Design" },
  { name: "Carmela", team: "Engineering" },
  { name: "Paulie", team: "Engineering" },
  { name: "Silvio", team: "Engineering" },
  { name: "Meadow", team: "Docs" },
  { name: "Junior", team: "Docs" },
  { name: "Hesh", team: "Research" },
];
export const REVIEW_LINKS = [
  { from: "Vinny", to: "Tony", reviews: 12 },
  { from: "Vinny", to: "Carmela", reviews: 5 },
  { from: "Tony", to: "Paulie", reviews: 3 },
  { from: "Carmela", to: "Paulie", reviews: 9 },
  { from: "Carmela", to: "Silvio", reviews: 7 },
  { from: "Silvio", to: "Meadow", reviews: 2 },
  { from: "Meadow", to: "Junior", reviews: 4 },
  { from: "Hesh", to: "Vinny", reviews: 6 },
  { from: "Hesh", to: "Silvio", reviews: 1 },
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

/**
 * A budget by department and team, as a hierarchy's flat rows: a department
 * with no value is the sum of its teams, and Marketing is a team of its own.
 */
export const BUDGET = [
  { team: "Engineering" },
  { team: "Platform", parent: "Engineering", spend: 420 },
  { team: "Product", parent: "Engineering", spend: 380 },
  { team: "Sales" },
  { team: "Field", parent: "Sales", spend: 340 },
  { team: "Inside", parent: "Sales", spend: 180 },
  { team: "Marketing", spend: 210 },
];

/** Revenue by channel and product line, for the marimekko: Wholesale sells no lighting. */
export const CHANNEL_LINES = [
  { channel: "Online", gardens: 420, pods: 260, lighting: 90 },
  { channel: "Retail", gardens: 310, pods: 80, lighting: 60 },
  { channel: "Wholesale", gardens: 150, pods: 50, lighting: 0 },
];

export const LINE_SERIES = [
  { key: "gardens", label: "Gardens" },
  { key: "pods", label: "Seed pods" },
  { key: "lighting", label: "Lighting" },
];
