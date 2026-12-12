/** Small, fixed datasets for the charts' do/don't examples, sized for a ~340px card. */
export const QUARTERS = [
  { quarter: "Q1", revenue: 182, costs: 121, refunds: 14, fees: 9, tax: 22, other: 6 },
  { quarter: "Q2", revenue: 205, costs: 134, refunds: 17, fees: 10, tax: 25, other: 7 },
  { quarter: "Q3", revenue: 231, costs: 140, refunds: 12, fees: 12, tax: 28, other: 5 },
  { quarter: "Q4", revenue: 268, costs: 152, refunds: 19, fees: 13, tax: 31, other: 8 },
];

export const WEEKS = Array.from({ length: 12 }, (_, i) => ({
  week: `W${i + 1}`,
  visits: Math.round(1_200 + i * 40 + Math.sin(i / 1.6) * 120),
}));

/** Orders a day over two weeks, lower at the weekends: counts in separate days. */
export const DAYS = [42, 38, 51, 47, 55, 31, 28, 49, 53, 58, 50, 61, 36, 33].map((orders, i) => ({
  day: `D${i + 1}`,
  orders,
}));

export const PLANS = [
  { plan: "Enterprise", seats: 4_200 },
  { plan: "Team", seats: 2_900 },
  { plan: "Starter", seats: 1_300 },
];

export const SOURCES = [
  { source: "Search", visits: 52 },
  { source: "Direct", visits: 27 },
  { source: "Referral", visits: 13 },
  { source: "Social", visits: 8 },
];

export const MANY_SOURCES = [
  { source: "Search", visits: 31 },
  { source: "Direct", visits: 18 },
  { source: "Referral", visits: 11 },
  { source: "Social", visits: 9 },
  { source: "Email", visits: 8 },
  { source: "Partners", visits: 7 },
  { source: "Ads", visits: 6 },
  { source: "Events", visits: 4 },
  { source: "Podcasts", visits: 3 },
  { source: "Print", visits: 2 },
  { source: "Other", visits: 1 },
];

/** Campaigns: spend against revenue, with orders and a channel, for a scatter. */
export const CAMPAIGNS = [
  { campaign: "Seed sale", channel: "Search", spend: 2_400, revenue: 9_600, orders: 310 },
  { campaign: "Herb kits", channel: "Search", spend: 1_800, revenue: 6_900, orders: 240 },
  { campaign: "Tomato week", channel: "Search", spend: 1_200, revenue: 4_300, orders: 150 },
  { campaign: "Seed swap", channel: "Social", spend: 900, revenue: 1_700, orders: 70 },
  { campaign: "Balconies", channel: "Social", spend: 1_500, revenue: 3_600, orders: 120 },
  { campaign: "Pollinators", channel: "Social", spend: 2_200, revenue: 4_100, orders: 130 },
  { campaign: "Newsletter", channel: "Email", spend: 150, revenue: 2_900, orders: 105 },
  { campaign: "Win-back", channel: "Email", spend: 300, revenue: 1_800, orders: 60 },
  { campaign: "Gift guide", channel: "Email", spend: 450, revenue: 5_200, orders: 160 },
];

/** Stores' satisfaction scores, out of 100, last year and this: a dot chart's rows. */
export const STORES = [
  { store: "Portland", last: 78, now: 86 },
  { store: "Austin", last: 82, now: 84 },
  { store: "Denver", last: 71, now: 80 },
  { store: "Chicago", last: 88, now: 85 },
  { store: "Boston", last: 74, now: 83 },
];

export const STORE_SERIES = [
  { key: "last", label: "Last year" },
  { key: "now", label: "This year" },
];

/** Units sold by product, most first, and the same alphabetically: a lollipop's rows. */
export const PRODUCTS = [
  { product: "Herb starter kit", units: 412 },
  { product: "Seed pod refills", units: 365 },
  { product: "Grow light", units: 298 },
  { product: "Pod Max", units: 214 },
  { product: "Watering can", units: 176 },
  { product: "Plant food", units: 142 },
];

/** Visits a week and the share that signed up: a count and a rate, for a composed chart's two axes. */
export const SIGNUPS = WEEKS.slice(0, 8).map((week, i) => ({
  ...week,
  rate: [0.041, 0.038, 0.044, 0.047, 0.043, 0.05, 0.052, 0.049][i]!,
}));

/** A quarter from revenue to profit, thousands of US dollars, with the gross profit and the result as subtotals. */
export const LEDGER = [
  { line: "Revenue", amount: 480 },
  { line: "Costs", amount: -190 },
  { line: "Gross", subtotal: true },
  { line: "Payroll", amount: -150 },
  { line: "Other", amount: 25 },
  { line: "Profit", subtotal: true },
];

/** A week's cash, thousands of US dollars: payroll goes out before payments come in, and the balance dips below 0. */
export const CASH_WEEK = [
  { item: "Opening", amount: 40, balance: true },
  { item: "Payroll", amount: -70 },
  { item: "Payments", amount: 90 },
  { item: "Rent", amount: -20 },
  { item: "Closing", balance: true },
];

/** A month's trials: how many people reached each stage, from the pricing page to paying. */
export const TRIAL_FUNNEL = [
  { stage: "Visited pricing", people: 18_400 },
  { stage: "Started a trial", people: 3_310 },
  { stage: "Connected a calendar", people: 2_240 },
  { stage: "Invited a teammate", people: 1_420 },
  { stage: "Paid", people: 510 },
];

/** A month's checkouts in four stages, from a filled cart to a paid order. */
export const CHECKOUT = [
  { stage: "Cart", people: 5_000 },
  { stage: "Delivery details", people: 3_870 },
  { stage: "Payment", people: 2_640 },
  { stage: "Paid", people: 2_320 },
];

/** The same checkouts, a stage for every field of the form. */
export const CHECKOUT_FIELDS = [
  "Cart",
  "Email",
  "Name",
  "Address",
  "Postcode",
  "Delivery",
  "Card number",
  "Expiry",
  "Review",
  "Paid",
].map((stage, i) => ({ stage, people: Math.round(5_000 * 0.92 ** i) }));

const cents = (v: number) => Math.round(v * 100) / 100;

/** A share's daily prices over `days` trading days from 2 March 2026, weekends left out. */
function tradingDays(days: number, start: number) {
  const rows = [];
  let close = start;
  for (let d = 0, i = 0; i < days; d++) {
    const day = new Date(2026, 2, 2 + d);
    if (day.getDay() === 0 || day.getDay() === 6) continue;
    const open = cents(close + Math.sin(i * 2.1) * 0.9);
    close = cents(open + Math.sin(i * 1.3 + 0.6) * 3.4 + 0.4);
    const high = cents(Math.max(open, close) + 0.5 + Math.abs(Math.cos(i * 1.7)) * 1.5);
    const low = cents(Math.min(open, close) - 0.4 - Math.abs(Math.sin(i * 2.3)) * 1.4);
    rows.push({ day, open, high, low, close });
    i++;
  }
  return rows;
}

/** Two weeks of a share's daily prices. */
export const PRICES = tradingDays(10, 182.4);

/** A year of them: 250 trading days. */
export const PRICES_YEAR = tradingDays(250, 182.4);

/**
 * `count` values around `mean`, seeded so every render draws the same ones:
 * a Park–Miller sequence, three draws summed for a hump rather than a flat run.
 */
function spread(seed: number, count: number, mean: number, width: number): number[] {
  let state = seed * 104_729;
  const next = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
  return Array.from({ length: count }, () => {
    const hump = (next() + next() + next()) / 3 - 0.5;
    return Math.round((mean + hump * width) * 10) / 10;
  });
}

/** Hours to deliver, by warehouse: a same-day hump and a next-day hump, which a box spans as one. */
export const DELIVERIES = (
  [
    ["Portland", 22, 18],
    ["Austin", 16, 24],
    ["Denver", 20, 20],
  ] as const
).flatMap(([warehouse, sameDay, nextDay], i) =>
  [...spread(11 + i, sameDay, 6, 8), ...spread(31 + i, nextDay, 26, 12)].map((hours) => ({
    warehouse,
    hours,
  })),
);

/** Hours to a first review, by team: 24 pull requests each, few enough for a dot apiece. */
export const REVIEWS = (
  [
    ["Web", 6],
    ["Mobile", 9],
    ["Data", 4],
  ] as const
).flatMap(([team, mean], i) => spread(51 + i, 24, mean, 10).map((hours) => ({ team, hours })));

/** The same three teams with 300 pull requests each. */
export const MANY_REVIEWS = (
  [
    ["Web", 6],
    ["Mobile", 9],
    ["Data", 4],
  ] as const
).flatMap(([team, mean], i) => spread(71 + i, 300, mean, 10).map((hours) => ({ team, hours })));

/** Minutes to a first reply, by the day a ticket came in, slower towards the weekend. */
export const REPLIES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].flatMap((day, i) =>
  spread(91 + i, 16, 24 + i * 6, 24).map((minutes) => ({ day, minutes })),
);

/** The same replies in the order the tickets were closed, so the days arrive out of order. */
export const REPLIES_AS_CLOSED = ["Thu", "Sun", "Tue", "Sat", "Mon", "Fri", "Wed"].flatMap((day) =>
  REPLIES.filter((reply) => reply.day === day),
);

/** Trial conversion by country, a rate, for a choropleth. Names as world-atlas spells them. */
export const COUNTRY_CONVERSION = [
  { country: "United States of America", rate: 0.34 },
  { country: "Canada", rate: 0.31 },
  { country: "Brazil", rate: 0.22 },
  { country: "United Kingdom", rate: 0.38 },
  { country: "France", rate: 0.29 },
  { country: "Germany", rate: 0.41 },
  { country: "Sweden", rate: 0.46 },
  { country: "Russia", rate: 0.15 },
  { country: "India", rate: 0.17 },
  { country: "China", rate: 0.12 },
  { country: "Japan", rate: 0.28 },
  { country: "Australia", rate: 0.35 },
  { country: "South Africa", rate: 0.21 },
];

/** The same countries' teams, a raw count that follows how big each country is. */
export const COUNTRY_TEAMS = [
  { country: "United States of America", teams: 1_840 },
  { country: "Canada", teams: 610 },
  { country: "Brazil", teams: 520 },
  { country: "United Kingdom", teams: 240 },
  { country: "France", teams: 210 },
  { country: "Germany", teams: 230 },
  { country: "Sweden", teams: 60 },
  { country: "Russia", teams: 1_310 },
  { country: "India", teams: 890 },
  { country: "China", teams: 1_520 },
  { country: "Japan", teams: 180 },
  { country: "Australia", teams: 700 },
  { country: "South Africa", teams: 90 },
];

/** Teams in a few cities, and those cities' teams summed by country. */
export const CITY_TEAMS = [
  {
    city: "San Francisco",
    country: "United States of America",
    lon: -122.42,
    lat: 37.77,
    teams: 420,
  },
  { city: "New York", country: "United States of America", lon: -74.01, lat: 40.71, teams: 380 },
  { city: "Toronto", country: "Canada", lon: -79.38, lat: 43.65, teams: 140 },
  { city: "São Paulo", country: "Brazil", lon: -46.63, lat: -23.55, teams: 160 },
  { city: "London", country: "United Kingdom", lon: -0.13, lat: 51.51, teams: 350 },
  { city: "Berlin", country: "Germany", lon: 13.4, lat: 52.52, teams: 230 },
  { city: "Bengaluru", country: "India", lon: 77.59, lat: 12.97, teams: 300 },
  { city: "Tokyo", country: "Japan", lon: 139.69, lat: 35.69, teams: 210 },
  { city: "Sydney", country: "Australia", lon: 151.21, lat: -33.87, teams: 170 },
];
export const CITY_TEAMS_BY_COUNTRY = [
  ...CITY_TEAMS.reduce(
    (sum, row) => sum.set(row.country, (sum.get(row.country) ?? 0) + row.teams),
    new Map<string, number>(),
  ),
].map(([country, teams]) => ({ country, teams }));

/** Data regions, and a few of the routes between them, GB a day. */
export const REGION_PLACES: Record<string, readonly [number, number]> = {
  Oregon: [-120.5, 44],
  Virginia: [-77.5, 38.9],
  "São Paulo": [-46.63, -23.55],
  Dublin: [-6.26, 53.35],
  Frankfurt: [8.68, 50.11],
  Mumbai: [72.88, 19.08],
  Singapore: [103.82, 1.35],
  Tokyo: [139.69, 35.69],
  Sydney: [151.21, -33.87],
};
export const REGION_ROUTES = [
  { from: "Virginia", to: "Oregon", gb: 840 },
  { from: "Virginia", to: "Dublin", gb: 620 },
  { from: "Dublin", to: "Frankfurt", gb: 480 },
  { from: "Frankfurt", to: "Singapore", gb: 190 },
  { from: "Oregon", to: "Tokyo", gb: 350 },
  { from: "Singapore", to: "Sydney", gb: 230 },
];

/** Every pair of regions, both ways: 72 routes. */
export const ALL_REGION_ROUTES = Object.keys(REGION_PLACES).flatMap((from, i, names) =>
  names
    .filter((to) => to !== from)
    .map((to, j) => ({ from, to, gb: 40 + ((i * 7 + j * 13) % 9) * 60 })),
);

/** Two releases scored out of 5 on six measures. */
export const RELEASE_RATINGS = [
  { measure: "Speed", last: 3.4, now: 4.4 },
  { measure: "Reliability", last: 4.1, now: 4.3 },
  { measure: "Ease of use", last: 3.2, now: 4 },
  { measure: "Docs", last: 2.6, now: 3.9 },
  { measure: "Support", last: 4.2, now: 3.6 },
  { measure: "Price", last: 3.8, now: 3.1 },
];

export const RELEASE_RATING_SERIES = [
  { key: "last", label: "Last release" },
  { key: "now", label: "This release" },
];

/** The same six measures, scored for five apps. */
export const APP_RATINGS = RELEASE_RATINGS.map(({ measure }, i) => ({
  measure,
  web: [4.2, 3.9, 4.1, 3.4, 3.8, 3.5][i],
  ios: [4.4, 4.2, 3.6, 3.1, 3.5, 3.9][i],
  android: [3.7, 3.6, 3.9, 3.6, 3.3, 4.2][i],
  desktop: [3.9, 4.4, 3.3, 3.8, 4.1, 3.2][i],
  api: [4.6, 4.1, 2.9, 4.3, 3.7, 3.6][i],
}));

export const APP_RATING_SERIES = [
  { key: "web", label: "Web" },
  { key: "ios", label: "iOS" },
  { key: "android", label: "Android" },
  { key: "desktop", label: "Desktop" },
  { key: "api", label: "API" },
];

/** Fourteen measures for one release: too many spokes for a radar. */
export const RELEASE_RATINGS_ALL = [
  "Speed",
  "Reliability",
  "Ease of use",
  "Docs",
  "Support",
  "Price",
  "Onboarding",
  "Search",
  "Exports",
  "Mobile app",
  "Integrations",
  "Security",
  "Accessibility",
  "Billing",
].map((measure, i) => ({
  measure,
  last: Math.round((3 + Math.sin(i * 1.3) * 0.9) * 10) / 10,
  now: Math.round((3.6 + Math.cos(i * 0.9) * 0.8) * 10) / 10,
}));

/** Support tickets opened in each hour of an average day: a radial chart's clock. */
export const HOURLY_TICKETS = [
  [6, 9],
  [4, 7],
  [3, 5],
  [2, 4],
  [3, 3],
  [6, 3],
  [14, 5],
  [28, 8],
  [46, 13],
  [62, 19],
  [58, 24],
  [54, 27],
  [41, 29],
  [49, 28],
  [53, 26],
  [50, 24],
  [44, 22],
  [35, 21],
  [24, 20],
  [19, 21],
  [17, 22],
  [15, 20],
  [12, 16],
  [9, 12],
].map(([weekday, weekend], hour) => ({
  hour: `${String(hour).padStart(2, "0")}:00`,
  weekday,
  weekend,
}));

export const HOURLY_TICKET_SERIES = [
  { key: "weekday", label: "Weekdays" },
  { key: "weekend", label: "Weekends" },
];

/** The same day's tickets by channel: four series, too many for a radial chart's bars. */
export const HOURLY_CHANNELS = HOURLY_TICKETS.map(({ hour, weekday }, i) => ({
  hour,
  email: Math.round(weekday * 0.4),
  chat: Math.round(weekday * 0.3 + (i % 5)),
  phone: Math.round(weekday * 0.2),
  social: Math.round(weekday * 0.1 + (i % 3)),
}));

export const HOURLY_CHANNEL_SERIES = [
  { key: "email", label: "Email" },
  { key: "chat", label: "Chat" },
  { key: "phone", label: "Phone" },
  { key: "social", label: "Social" },
];

/** The same day's tickets, each hour named in full. */
export const HOURLY_TICKETS_LONG = HOURLY_TICKETS.map((row, hour) => ({
  ...row,
  hour: `From ${hour % 12 || 12} ${hour < 12 ? "am" : "pm"} to ${(hour + 1) % 12 || 12} ${hour + 1 < 12 || hour + 1 === 24 ? "am" : "pm"}`,
}));

/** Tickets by product: rows with no cycle to put round a dial. */
export const PRODUCT_TICKETS = [
  { product: "Billing", weekday: 48, weekend: 12 },
  { product: "Exports", weekday: 22, weekend: 6 },
  { product: "Search", weekday: 35, weekend: 18 },
  { product: "Mobile app", weekday: 41, weekend: 33 },
  { product: "Integrations", weekday: 29, weekend: 4 },
  { product: "Sign-in", weekday: 57, weekend: 21 },
];

/** A support team's day, each goal against its own target: a gauge's rings. */
export const TEAM_DAY = [
  { goal: "Orders packed", done: 412, target: 500 },
  { goal: "Tickets closed", done: 38, target: 45 },
  { goal: "Reviews answered", done: 9, target: 12 },
];

/** Six goals: too many rings for one gauge. */
export const TEAM_WEEK = [
  ...TEAM_DAY,
  { goal: "Returns processed", done: 21, target: 30 },
  { goal: "Calls returned", done: 17, target: 20 },
  { goal: "Articles updated", done: 4, target: 10 },
];

/** Quarter revenue by channel, in thousands of dollars: items on one measure. */
export const CHANNEL_REVENUE = [
  { channel: "Web", revenue: 48 },
  { channel: "Retail", revenue: 36 },
  { channel: "Wholesale", revenue: 22 },
  { channel: "Marketplace", revenue: 14 },
];

/**
 * A month's 240 orders: what each came to, on the web store or in the shop,
 * from a seeded generator so every render gets the same values. Web orders
 * gather near $44 and shop orders near $68, each with a tail of large ones.
 */
export const ORDER_VALUES = (() => {
  let seed = 0x5eed;
  // mulberry32: integer steps only, the same numbers in every engine.
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // About normal, as the sum of twelve uniforms.
  const normal = () => {
    let sum = -6;
    for (let i = 0; i < 12; i++) sum += random();
    return sum;
  };
  return Array.from({ length: 240 }, (_, i) => {
    const web = i % 8 < 5;
    const z = Math.max(-2.2, normal());
    return {
      channel: web ? "Web" : "Shop",
      value: Math.round((web ? 44 : 68) * (1 + 0.28 * z) ** 2),
    };
  });
})();

/**
 * A month's 1,000 deliveries: how far each went and how long it took, from a
 * seeded generator so every render gets the same points. Most are short, and
 * one in four left at rush hour and took about 18 minutes longer.
 */
export const DELIVERY_RUNS = (() => {
  let seed = 0xde11;
  // mulberry32: integer steps only, the same numbers in every engine.
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // About normal, as the sum of twelve uniforms.
  const normal = () => {
    let sum = -6;
    for (let i = 0; i < 12; i++) sum += random();
    return sum;
  };
  return Array.from({ length: 1000 }, (_, i) => {
    const far = Math.max(-1.8, normal());
    const km = Math.round((0.8 + 2.6 * (1 + 0.42 * far) ** 2) * 10) / 10;
    const rush = i % 4 === 0 ? 18 : 0;
    return { km, minutes: Math.round(10 + 3.4 * km + rush + 3 * normal()) };
  });
})();

/** A month's visits to the pricing page: where they came from, and whether they started a trial or left. */
export const PRICING_FLOWS = [
  { from: "Search", to: "Pricing", visits: 600 },
  { from: "Social", to: "Pricing", visits: 300 },
  { from: "Pricing", to: "Trial", visits: 500 },
  { from: "Pricing", to: "Left", visits: 400 },
];

/** A month's trials and departures by channel: three channels, two outcomes. */
export const CHANNEL_FLOWS = [
  { from: "Search", to: "Trial", visits: 300 },
  { from: "Search", to: "Left", visits: 500 },
  { from: "Social", to: "Trial", visits: 150 },
  { from: "Social", to: "Left", visits: 450 },
  { from: "Email", to: "Trial", visits: 120 },
  { from: "Email", to: "Left", visits: 80 },
];

/** The same month by campaign: many small sources in one column. */
export const CAMPAIGN_FLOWS = [
  ["Spring sale", 140],
  ["Webinar", 60],
  ["Newsletter", 90],
  ["Podcast", 30],
  ["Retargeting", 120],
  ["Referral", 40],
  ["Partner blog", 25],
  ["Launch post", 110],
  ["Video ad", 70],
  ["Meetup", 20],
  ["Case study", 35],
  ["Free tool", 85],
  ["Directory", 15],
  ["Help center", 50],
].flatMap(([from, visits]) => [
  { from, to: "Trial", visits: Math.round((visits as number) * 0.4) },
  { from, to: "Left", visits: Math.round((visits as number) * 0.6) },
]);

/** A help center's sections and their articles: three sections, ten articles. */
export const HELP_SECTIONS = [
  { page: "Help center" },
  { page: "Billing", parent: "Help center" },
  { page: "Invoices", parent: "Billing", views: 1_840 },
  { page: "Refunds", parent: "Billing", views: 960 },
  { page: "Plans", parent: "Billing", views: 1_420 },
  { page: "Taxes", parent: "Billing", views: 380 },
  { page: "Account", parent: "Help center" },
  { page: "Password", parent: "Account", views: 2_610 },
  { page: "Sign-in", parent: "Account", views: 1_150 },
  { page: "Profile", parent: "Account", views: 540 },
  { page: "Teams", parent: "Help center" },
  { page: "Invites", parent: "Teams", views: 870 },
  { page: "Roles", parent: "Teams", views: 430 },
  { page: "Single sign-on", parent: "Teams", views: 690 },
];

/** The same help center, each article named by its full title. */
export const HELP_TITLES = [
  { page: "Help center" },
  { page: "Billing and plans", parent: "Help center" },
  { page: "Download your invoices", parent: "Billing and plans", views: 1_840 },
  { page: "Ask for a refund", parent: "Billing and plans", views: 960 },
  { page: "Change your plan", parent: "Billing and plans", views: 1_420 },
  { page: "Your account", parent: "Help center" },
  { page: "Reset your password", parent: "Your account", views: 2_610 },
  { page: "Fix sign-in problems", parent: "Your account", views: 1_150 },
  { page: "Working in teams", parent: "Help center" },
  { page: "Invite people to your team", parent: "Working in teams", views: 870 },
  { page: "Set up single sign-on", parent: "Working in teams", views: 690 },
];

/** A support team's people, each on a shift. */
export const SUPPORT_PEOPLE = [
  { name: "Ana", shift: "Early" },
  { name: "Bo", shift: "Early" },
  { name: "Cam", shift: "Early" },
  { name: "Di", shift: "Late" },
  { name: "Ed", shift: "Late" },
  { name: "Flo", shift: "Late" },
  { name: "Gil", shift: "Weekend" },
  { name: "Hu", shift: "Weekend" },
];

/** Who handed tickets to whom in November, and how many, either way round. */
export const SUPPORT_HANDOFFS = [
  { from: "Ana", to: "Bo", tickets: 22 },
  { from: "Ana", to: "Cam", tickets: 15 },
  { from: "Bo", to: "Cam", tickets: 18 },
  { from: "Di", to: "Ed", tickets: 20 },
  { from: "Ed", to: "Flo", tickets: 16 },
  { from: "Di", to: "Flo", tickets: 11 },
  { from: "Gil", to: "Hu", tickets: 14 },
  { from: "Cam", to: "Di", tickets: 9 },
  { from: "Flo", to: "Gil", tickets: 6 },
  { from: "Hu", to: "Ana", tickets: 4 },
];

/**
 * A hundred people on five shifts, each handing tickets to two or three
 * others: too many nodes for a network to name.
 */
export const SUPPORT_CROWD = Array.from({ length: 100 }, (_, i) => ({
  name: `Agent ${i + 1}`,
  shift: ["Early", "Late", "Night", "Weekend", "On call"][i % 5]!,
}));

export const SUPPORT_CROWD_HANDOFFS = SUPPORT_CROWD.flatMap((_, i) =>
  [1, 7, 31].slice(0, 2 + (i % 2)).map((step) => ({
    from: `Agent ${i + 1}`,
    to: `Agent ${((i + step) % 100) + 1}`,
    tickets: 1 + ((i * step) % 9),
  })),
);

/** Revenue against the same quarter last year, by region: a share, signed. */
export const REGION_QUARTERS = (
  [
    ["North", [0.08, 0.12, 0.05, 0.14]],
    ["South", [-0.04, -0.09, -0.02, 0.03]],
    ["East", [0.16, 0.11, 0.2, 0.18]],
    ["West", [-0.12, -0.18, -0.07, -0.03]],
  ] as const
).flatMap(([region, changes]) =>
  changes.map((change, i) => ({ region, quarter: `Q${i + 1}`, change })),
);

/** Support tickets opened in a week, by day and part of the day. Wednesday's are missing. */
export const TICKET_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].flatMap((day, d) =>
  (["Morning", "Afternoon", "Evening"] as const).map((part, p) => ({
    day,
    part,
    tickets: day === "Wed" ? null : Math.round((d < 5 ? 40 : 18) * [1.2, 1, 0.55][p]! + d * 3),
  })),
);

/** Orders by day and hour: a week of 24 hours each. */
export const ORDER_HOURS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].flatMap((day, d) =>
  Array.from({ length: 24 }, (_, hour) => ({
    day,
    hour: `${hour}:00`,
    orders: Math.round(20 + 60 * Math.exp(-((hour - 13) ** 2) / 18) + d * 2),
  })),
);

/** A year's renewals, out of the memberships that came up for renewal: one share of a known whole. */
export const RENEWED = [{ status: "Renewed", members: 1_732 }];
export const RENEWALS_DUE = 2_310;

const sprint = (day: number) => new Date(2026, 2, day);

/** A short project plan in March, by team, with a launch milestone that ends as it starts. */
export const PROJECT_PLAN = [
  { task: "Research", team: "Design", start: sprint(2), end: sprint(6) },
  { task: "Designs", team: "Design", start: sprint(5), end: sprint(13) },
  { task: "Build", team: "Engineering", start: sprint(9), end: sprint(24) },
  { task: "Testing", team: "Engineering", start: sprint(19), end: sprint(27) },
  { task: "Launch", team: "Marketing", start: sprint(30), end: sprint(30) },
];
/** The plan's "today", fixed so the examples never move. */
export const PLAN_TODAY = sprint(16);

/** A year's spend by department and team, in US dollars: a department is the sum of its teams. */
export const TEAM_SPEND = [
  { team: "Engineering" },
  { team: "Platform", parent: "Engineering", spend: 420_000 },
  { team: "Product", parent: "Engineering", spend: 380_000 },
  { team: "Data", parent: "Engineering", spend: 210_000 },
  { team: "Sales" },
  { team: "Field", parent: "Sales", spend: 340_000 },
  { team: "Inside", parent: "Sales", spend: 180_000 },
  { team: "Partners", parent: "Sales", spend: 120_000 },
  { team: "Marketing" },
  { team: "Growth", parent: "Marketing", spend: 210_000 },
  { team: "Brand", parent: "Marketing", spend: 150_000 },
  { team: "Events", parent: "Marketing", spend: 80_000 },
];

/** The same spend, split down to every squad: forty small parts. */
export const SQUAD_SPEND = Object.entries({
  Engineering: 1_010_000,
  Sales: 640_000,
  Marketing: 440_000,
}).flatMap(([department, spend], d) => [
  { team: department },
  ...Array.from({ length: [18, 12, 10][d]! }, (_, i) => ({
    team: `${department} squad ${i + 1}`,
    parent: department,
    spend: Math.round((spend * 0.12 * 0.88 ** i) / 1_000) * 1_000,
  })),
]);

/** A year's revenue by region, country and city, in US dollars: three levels deep in places. */
export const MARKET_REVENUE = [
  { market: "Americas" },
  { market: "United States", parent: "Americas" },
  { market: "New York", parent: "United States", revenue: 380_000 },
  { market: "Chicago", parent: "United States", revenue: 140_000 },
  { market: "Canada", parent: "Americas", revenue: 190_000 },
  { market: "Europe" },
  { market: "Germany", parent: "Europe" },
  { market: "Berlin", parent: "Germany", revenue: 150_000 },
  { market: "Munich", parent: "Germany", revenue: 110_000 },
  { market: "France", parent: "Europe", revenue: 130_000 },
];

/**
 * The same revenue, split down to every store: each city into two districts
 * and each district into two stores, so five levels deep in places.
 */
export const STORE_REVENUE = MARKET_REVENUE.flatMap((row) => {
  if (row.revenue === undefined) return [row];
  const { revenue, ...place } = row;
  return [
    place,
    ...["North", "South"].flatMap((side, d) => {
      const district = `${row.market} ${side}`;
      const share = revenue * [0.6, 0.4][d]!;
      return [
        { market: district, parent: row.market },
        { market: `${district} 1`, parent: district, revenue: Math.round(share * 0.7) },
        { market: `${district} 2`, parent: district, revenue: Math.round(share * 0.3) },
      ];
    }),
  ];
});

/** A year's revenue by sales channel and product line, in US dollars: a marimekko's columns and cells. */
export const CHANNEL_SALES = [
  { channel: "Online", gardens: 420_000, pods: 260_000, lights: 160_000 },
  { channel: "Retail", gardens: 240_000, pods: 80_000, lights: 180_000 },
  { channel: "Resellers", gardens: 160_000, pods: 90_000, lights: 70_000 },
  { channel: "Wholesale", gardens: 120_000, pods: 80_000, lights: 0 },
];

export const PRODUCT_LINES = [
  { key: "gardens", label: "Gardens" },
  { key: "pods", label: "Seed pods" },
  { key: "lights", label: "Lighting" },
];

/** The same lines by quarter: four columns of about the same revenue. */
export const QUARTER_SALES = [
  { quarter: "Q1", gardens: 230_000, pods: 120_000, lights: 90_000 },
  { quarter: "Q2", gardens: 240_000, pods: 130_000, lights: 85_000 },
  { quarter: "Q3", gardens: 225_000, pods: 135_000, lights: 100_000 },
  { quarter: "Q4", gardens: 245_000, pods: 125_000, lights: 135_000 },
];

/** The same revenue by every store: fourteen columns, most of them small. */
export const STORE_SALES = Array.from({ length: 14 }, (_, i) => {
  const total = 360_000 * 0.72 ** i;
  const part = (share: number) => Math.round((total * share) / 1_000) * 1_000;
  return { channel: `Store ${i + 1}`, gardens: part(0.5), pods: part(0.3), lights: part(0.2) };
});

/** The same channels cut into eight product lines, most of them small. */
export const MANY_PRODUCT_LINES = [
  { key: "gardens", label: "Gardens" },
  { key: "pods", label: "Seed pods" },
  { key: "lights", label: "Lighting" },
  { key: "food", label: "Plant food" },
  { key: "pots", label: "Pots" },
  { key: "tools", label: "Tools" },
  { key: "kits", label: "Kits" },
  { key: "gifts", label: "Gift cards" },
];

export const CHANNEL_LINE_SALES = CHANNEL_SALES.map(({ channel, gardens, pods, lights }) => ({
  channel,
  gardens: gardens * 0.6,
  pods: pods * 0.7,
  lights,
  food: gardens * 0.15,
  pots: gardens * 0.1,
  tools: gardens * 0.08,
  kits: pods * 0.2,
  gifts: pods * 0.1,
}));
