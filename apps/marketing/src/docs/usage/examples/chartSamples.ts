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
export const DELIVERIES = (() => {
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
