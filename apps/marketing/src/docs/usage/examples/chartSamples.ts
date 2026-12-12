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
