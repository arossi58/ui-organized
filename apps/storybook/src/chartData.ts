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

/**
 * A month's visits: where they came from, the page they landed on, and
 * whether they signed up. Every page passes on all it takes in.
 */
export const VISIT_FLOWS = [
  { from: "Search", to: "Home", visits: 4_200 },
  { from: "Search", to: "Pricing", visits: 1_800 },
  { from: "Social", to: "Home", visits: 2_100 },
  { from: "Social", to: "Blog", visits: 1_600 },
  { from: "Email", to: "Pricing", visits: 900 },
  { from: "Email", to: "Blog", visits: 400 },
  { from: "Home", to: "Signed up", visits: 1_900 },
  { from: "Home", to: "Left", visits: 4_400 },
  { from: "Pricing", to: "Signed up", visits: 1_500 },
  { from: "Pricing", to: "Left", visits: 1_200 },
  { from: "Blog", to: "Signed up", visits: 300 },
  { from: "Blog", to: "Left", visits: 1_700 },
];

/**
 * What a design system is made of: its sections, their parts, and the docs
 * pages each part has. A parent's pages are its parts' sum.
 */
export const SYSTEM_PARTS = [
  { part: "UI Organized" },
  { part: "Foundations", parent: "UI Organized" },
  { part: "Color", parent: "Foundations", pages: 4 },
  { part: "Typography", parent: "Foundations", pages: 3 },
  { part: "Spacing", parent: "Foundations", pages: 2 },
  { part: "Components", parent: "UI Organized" },
  { part: "Forms", parent: "Components" },
  { part: "Button", parent: "Forms", pages: 3 },
  { part: "Input", parent: "Forms", pages: 4 },
  { part: "Select", parent: "Forms", pages: 3 },
  { part: "Overlays", parent: "Components" },
  { part: "Dialog", parent: "Overlays", pages: 3 },
  { part: "Tooltip", parent: "Overlays", pages: 2 },
  { part: "Charts", parent: "UI Organized" },
  { part: "Line chart", parent: "Charts", pages: 5 },
  { part: "Sankey chart", parent: "Charts", pages: 3 },
  { part: "Tree chart", parent: "Charts", pages: 3 },
];

/** Who works on a design system: each team, the team it reports to, and how many are on it. */
export const ORG_TEAMS = [
  { team: "UI Organized" },
  { team: "Design", parent: "UI Organized" },
  { team: "Product design", parent: "Design", people: 4 },
  { team: "Brand", parent: "Design", people: 2 },
  { team: "Engineering", parent: "UI Organized" },
  { team: "Web", parent: "Engineering", people: 5 },
  { team: "Native", parent: "Engineering", people: 3 },
  { team: "Docs", parent: "UI Organized", people: 2 },
];

/** Who reviews a design system's work: each person, and the team they are on. */
export const REVIEWERS = [
  { name: "Ada", team: "Design" },
  { name: "Ben", team: "Design" },
  { name: "Cleo", team: "Design" },
  { name: "Dev", team: "Design" },
  { name: "Eli", team: "Engineering" },
  { name: "Fay", team: "Engineering" },
  { name: "Gus", team: "Engineering" },
  { name: "Hal", team: "Engineering" },
  { name: "Ivy", team: "Engineering" },
  { name: "Jo", team: "Engineering" },
  { name: "Kai", team: "Docs" },
  { name: "Lea", team: "Docs" },
  { name: "Max", team: "Research" },
  { name: "Nia", team: "Research" },
];

/** Who reviewed whose pull requests in November, and how many, either way round. */
export const REVIEWS = [
  { from: "Ada", to: "Ben", reviews: 14 },
  { from: "Ada", to: "Cleo", reviews: 9 },
  { from: "Ben", to: "Cleo", reviews: 6 },
  { from: "Cleo", to: "Dev", reviews: 5 },
  { from: "Ada", to: "Eli", reviews: 7 },
  { from: "Ben", to: "Fay", reviews: 4 },
  { from: "Dev", to: "Gus", reviews: 3 },
  { from: "Eli", to: "Fay", reviews: 18 },
  { from: "Eli", to: "Gus", reviews: 12 },
  { from: "Fay", to: "Hal", reviews: 10 },
  { from: "Gus", to: "Hal", reviews: 8 },
  { from: "Hal", to: "Ivy", reviews: 11 },
  { from: "Ivy", to: "Jo", reviews: 9 },
  { from: "Eli", to: "Jo", reviews: 6 },
  { from: "Fay", to: "Ivy", reviews: 5 },
  { from: "Kai", to: "Lea", reviews: 8 },
  { from: "Kai", to: "Eli", reviews: 4 },
  { from: "Lea", to: "Jo", reviews: 3 },
  { from: "Kai", to: "Ada", reviews: 2 },
  { from: "Max", to: "Nia", reviews: 7 },
  { from: "Max", to: "Ada", reviews: 5 },
  { from: "Nia", to: "Ben", reviews: 3 },
  { from: "Nia", to: "Hal", reviews: 2 },
];
