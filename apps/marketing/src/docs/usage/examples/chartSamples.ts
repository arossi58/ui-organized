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
