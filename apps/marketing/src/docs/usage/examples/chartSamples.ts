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
