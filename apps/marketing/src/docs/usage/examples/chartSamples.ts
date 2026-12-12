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
