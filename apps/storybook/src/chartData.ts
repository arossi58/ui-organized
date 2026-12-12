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

/** Sessions by device: three parts of one whole, one of them most of it, which a pie shows plainly. */
export const DEVICES = [
  { device: "Desktop", sessions: 5_820 },
  { device: "Mobile", sessions: 3_960 },
  { device: "Tablet", sessions: 640 },
];

/** Orders a day over two weeks, lower at the weekends: counts in separate days, drawn as columns. */
export const DAILY_ORDERS = [42, 38, 51, 47, 55, 31, 28, 49, 53, 58, 50, 61, 36, 33].map(
  (orders, i) => ({ day: new Date(Date.UTC(2026, 10, 17 + i)), orders }),
);

/**
 * Last quarter's campaigns: what each cost, what it brought in and how many
 * orders, by channel. Spend and revenue rise together, and email earns the
 * most for the least: a correlation, and a cluster, which a scatter shows.
 */
export const CAMPAIGNS = [
  { campaign: "Spring seed sale", channel: "Search", spend: 2_400, revenue: 9_600, orders: 310 },
  { campaign: "Herb starter kits", channel: "Search", spend: 1_800, revenue: 6_900, orders: 240 },
  { campaign: "Tomato week", channel: "Search", spend: 1_200, revenue: 4_300, orders: 150 },
  { campaign: "Brand terms", channel: "Search", spend: 600, revenue: 3_900, orders: 140 },
  { campaign: "Grow lights", channel: "Search", spend: 3_100, revenue: 8_200, orders: 190 },
  { campaign: "Seed swap", channel: "Social", spend: 900, revenue: 1_700, orders: 70 },
  { campaign: "Balcony gardens", channel: "Social", spend: 1_500, revenue: 3_600, orders: 120 },
  { campaign: "Microgreens reel", channel: "Social", spend: 700, revenue: 2_600, orders: 95 },
  { campaign: "Pollinator month", channel: "Social", spend: 2_200, revenue: 4_100, orders: 130 },
  { campaign: "Newsletter", channel: "Email", spend: 150, revenue: 2_900, orders: 105 },
  { campaign: "Win-back", channel: "Email", spend: 300, revenue: 1_800, orders: 60 },
  { campaign: "Restock alerts", channel: "Email", spend: 200, revenue: 3_400, orders: 125 },
  { campaign: "Gift guide", channel: "Email", spend: 450, revenue: 5_200, orders: 160 },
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

/** Each region's revenue in two quarters: a slope chart's two columns. Millions of US dollars. */
export const SLOPE = [
  { quarter: "Q3", na: 42, eu: 35, apac: 28, latam: 12 },
  { quarter: "Q4", na: 51, eu: 38, apac: 36, latam: 15 },
];

export const SLOPE_SERIES = [
  { key: "na", label: "North America" },
  { key: "eu", label: "Europe" },
  { key: "apac", label: "Asia Pacific" },
  { key: "latam", label: "Latin America" },
];

/** Five templates' rank by installs, month by month: each month's ranks run 1 to 5. */
export const RANKS = MONTHS.slice(0, 6).map((month, i) => ({
  month,
  dashboard: [1, 1, 2, 2, 3, 3][i]!,
  storefront: [2, 3, 1, 1, 1, 2][i]!,
  blog: [3, 2, 3, 4, 2, 1][i]!,
  docs: [4, 5, 5, 3, 4, 4][i]!,
  portfolio: [5, 4, 4, 5, 5, 5][i]!,
}));

export const RANK_SERIES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "storefront", label: "Storefront" },
  { key: "blog", label: "Blog" },
  { key: "docs", label: "Docs" },
  { key: "portfolio", label: "Portfolio" },
];

/** A rank, written as one: "#1". */
export const RANK = (value: number) => `#${value}`;

/**
 * Subscription revenue: actual to August, then a forecast to December whose
 * 80% interval widens as it reaches further. The forecast starts at August's
 * actual, so the two lines meet.
 */
export const FORECAST = MONTHS.map((month, i) => {
  const actual = REVENUE[i]!.subscriptions;
  const ahead = i - 7;
  const forecast = ahead >= 0 ? Math.round(REVENUE[7]!.subscriptions + ahead * 1_500) : null;
  const spread = ahead * 1_400;
  return {
    month,
    actual: ahead <= 0 ? actual : null,
    forecast,
    low: forecast === null ? null : forecast - spread,
    high: forecast === null ? null : forecast + spread,
  };
});

export const FORECAST_SERIES = [
  { key: "actual", label: "Actual" },
  { key: "forecast", label: "Forecast" },
];

/** Requests a second at second `t` of a fixed morning, the same every run. */
export const requestsAt = (t: number) => ({
  time: new Date(Date.UTC(2026, 0, 12, 9, 0, t)),
  requests: Math.round(240 + Math.sin(t / 4) * 60 + Math.sin(t / 1.3) * 18 + (t % 7) * 4),
});

/** Satisfaction by store out of 100, last year and this: a dot plot's and a dumbbell's rows. */
export const STORES = [
  { store: "Portland", last: 78, now: 86 },
  { store: "Austin", last: 82, now: 84 },
  { store: "Denver", last: 71, now: 80 },
  { store: "Chicago", last: 88, now: 85 },
  { store: "Boston", last: 74, now: 83 },
  { store: "Seattle", last: 80, now: 91 },
];

export const STORE_SERIES = [
  { key: "last", label: "Last year" },
  { key: "now", label: "This year" },
];

/** Units sold last month by product, most first: a lollipop's rows. */
export const PRODUCTS = [
  { product: "Herb starter kit", units: 412 },
  { product: "Seed pod refills", units: 365 },
  { product: "Grow light", units: 298 },
  { product: "Pod Max", units: 214 },
  { product: "Watering can", units: 176 },
  { product: "Plant food", units: 142 },
  { product: "Trellis set", units: 87 },
  { product: "Gift card", units: 54 },
];

/** Store sessions a month, and the share of them that ordered: a count and a rate, for a composed chart's two axes. */
export const SESSIONS = MONTHS.map((month, i) => ({
  month,
  sessions: Math.round(42_000 + i * 1_800 + Math.sin(i / 1.6) * 5_000),
  conversion: Math.round((0.026 + Math.cos(i / 2.1) * 0.006 + i * 0.0004) * 10_000) / 10_000,
}));

/** Subscription revenue a month, with its average over the three months to then. */
export const SUBSCRIPTIONS = REVENUE.map((row, i) => {
  const last = REVENUE.slice(Math.max(0, i - 2), i + 1);
  return {
    month: row.month,
    subscriptions: row.subscriptions,
    average: Math.round(last.reduce((n, r) => n + r.subscriptions, 0) / last.length),
  };
});

/**
 * A quarter's income statement, thousands of US dollars: revenue, what it cost
 * and what came in besides, with the gross and operating profit as subtotals.
 */
export const INCOME = [
  { line: "Revenue", amount: 520 },
  { line: "Cost of goods", amount: -210 },
  { line: "Gross profit", subtotal: true },
  { line: "Marketing", amount: -90 },
  { line: "Salaries", amount: -120 },
  { line: "Other income", amount: 30 },
  { line: "Operating profit", subtotal: true },
];

/**
 * A month's cash, thousands of US dollars: an opening balance with a value of
 * its own, what came in and went out, and the closing balance it left.
 */
export const CASH = [
  { item: "Opening balance", amount: 1_200, balance: true },
  { item: "Customer payments", amount: 860 },
  { item: "Payroll", amount: -540 },
  { item: "Rent", amount: -120 },
  { item: "Equipment", amount: -310 },
  { item: "Refunds", amount: -45 },
  { item: "Closing balance", balance: true },
];

/** A month's sign-ups: how many people reached each stage, from a visit to paying. */
export const SIGNUPS = [
  { stage: "Visited the site", people: 48_200 },
  { stage: "Signed up", people: 9_640 },
  { stage: "Started a trial", people: 4_120 },
  { stage: "Invited a teammate", people: 1_850 },
  { stage: "Paid", people: 690 },
];

/** A quarter's hiring: how many candidates reached each stage. */
export const HIRING = [
  { stage: "Applied", candidates: 640 },
  { stage: "Screened", candidates: 210 },
  { stage: "Interviewed", candidates: 72 },
  { stage: "Offered", candidates: 14 },
  { stage: "Hired", candidates: 11 },
];

/** The days of a week and its two-hour slots, as a heatmap's rows and columns. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = [
  "12am",
  "2am",
  "4am",
  "6am",
  "8am",
  "10am",
  "12pm",
  "2pm",
  "4pm",
  "6pm",
  "8pm",
  "10pm",
];

/**
 * Store sessions in a typical week, by day and two-hour slot: quiet overnight,
 * a morning rise and an evening peak, lighter at the weekend.
 */
export const WEEK_SESSIONS = WEEKDAYS.flatMap((day, d) =>
  SLOTS.map((slot, s) => {
    const hour = s * 2 + 1;
    const weekend = d >= 5;
    const shape =
      0.12 +
      (weekend ? 0.55 : 0.45) * Math.exp(-((hour - (weekend ? 12 : 10)) ** 2) / 10) +
      (weekend ? 0.5 : 0.85) * Math.exp(-((hour - 20) ** 2) / 8);
    return { day, slot, sessions: Math.round(420 * shape * (1 + Math.sin(d * 1.3) * 0.08)) };
  }),
);

/**
 * Revenue against the same month last year, by region, July to December: a
 * share, signed. The Middle East and Africa's December is not in yet.
 */
export const REGION_CHANGE = (
  [
    ["North America", [0.06, 0.08, 0.04, 0.11, 0.14, 0.18]],
    ["Europe", [-0.03, -0.05, 0.01, 0.03, 0.02, 0.07]],
    ["Asia Pacific", [0.12, 0.15, 0.21, 0.19, 0.24, 0.22]],
    ["Latin America", [-0.08, -0.12, -0.06, -0.02, 0.03, 0.05]],
    ["Middle East and Africa", [-0.15, -0.18, -0.09, -0.11, -0.04, null]],
  ] as const
).flatMap(([region, changes]) =>
  changes.map((change, i) => ({ region, month: MONTHS[6 + i]!, change })),
);

/** A signed share: "+12%", "-5%", "0%". */
export const SIGNED_PERCENT = {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 0,
} as const;

/** Members by plan: shares that don't fall on whole hundredths, for a waffle. */
export const MEMBER_PLANS = [
  { plan: "Annual", members: 4_820 },
  { plan: "Monthly", members: 3_150 },
  { plan: "Trial", members: 1_460 },
  { plan: "Team", members: 790 },
];

/** This year's renewals, out of the memberships that came up for renewal. */
export const RENEWALS = [{ status: "Renewed", members: 1_732 }];
export const RENEWALS_DUE = 2_310;

const spring = (month: number, day: number) => new Date(2026, month - 1, day);

/**
 * A spring release plan, each task with the team that owns it: overlapping
 * work, and two milestones that start and end on one day.
 */
export const RELEASE_PLAN = [
  { task: "Discovery", team: "Design", start: spring(3, 2), end: spring(3, 13) },
  { task: "Wireframes", team: "Design", start: spring(3, 9), end: spring(3, 20) },
  { task: "API", team: "Engineering", start: spring(3, 16), end: spring(4, 10) },
  { task: "Web app", team: "Engineering", start: spring(3, 23), end: spring(4, 24) },
  { task: "Beta", team: "Engineering", start: spring(4, 27), end: spring(4, 27) },
  { task: "Launch campaign", team: "Marketing", start: spring(4, 13), end: spring(5, 8) },
  { task: "Launch", team: "Marketing", start: spring(5, 11), end: spring(5, 11) },
];

/** The plan's "Today" and its code freeze, fixed so the stories never move. */
export const PLAN_TODAY = spring(4, 6);
export const CODE_FREEZE = { from: spring(4, 27), to: spring(5, 8) };
