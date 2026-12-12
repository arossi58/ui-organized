/**
 * The Reports page's numbers: the month-end pack Mossway sends its board.
 * Revenue comes from the Overview's daily model, so every page agrees on what
 * was sold; costs split the Overview's monthly costs into their parts, and the
 * forecast, the product lines and the units are fixed here.
 */
import { PRODUCTS, type SalesChannel } from "../data";
import { CHANNELS, MONTHS, TODAY, daysIn, totals } from "./OverviewPage.data";

// ─── Months ───────────────────────────────────────────────────────────────────

const MONTH_KEYS = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];

/** A month's first and last day, as ISO days. */
function monthSpan(key: string): [string, string] {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(Date.UTC(y!, m!, 0)).toISOString().slice(0, 10);
  return [`${key}-01`, last];
}

const channelKey = (channel: SalesChannel) => channel.toLowerCase().replace(/\s+/g, "-");

export const CHANNEL_SERIES = CHANNELS.map((channel) => ({
  key: channelKey(channel),
  label: channel,
}));

/** Each month's revenue by channel, since June. */
export const CHANNEL_MIX = MONTH_KEYS.map((key, i) => {
  const { byChannel } = totals(daysIn(...monthSpan(key)));
  return {
    month: MONTHS[i]!.month,
    ...Object.fromEntries(CHANNELS.map((c) => [channelKey(c), byChannel[c]])),
  };
});

// ─── The quarter so far ───────────────────────────────────────────────────────

const quarter = totals(daysIn("2026-10-01", TODAY));

export const QUARTER_TOTAL = quarter.revenue;

export const QUARTER_CHANNELS = CHANNELS.map((channel) => ({
  channel,
  revenue: quarter.byChannel[channel],
}));

// ─── Forecast ─────────────────────────────────────────────────────────────────

/**
 * How each month to March compares with November, and how far either way the
 * forecast could land (an 80% interval), widening as it looks further ahead.
 */
const AHEAD = [
  { month: "Dec", ratio: 1.12, spread: 0.06 },
  { month: "Jan", ratio: 0.82, spread: 0.1 },
  { month: "Feb", ratio: 0.78, spread: 0.14 },
  { month: "Mar", ratio: 0.86, spread: 0.18 },
];

const round100 = (n: number) => Math.round(n / 100) * 100;
const november = MONTHS[MONTHS.length - 1]!.revenue;

/**
 * Revenue to November, then the forecast to March. The forecast starts on
 * November's actual, so the two lines join.
 */
export const FORECAST = [
  ...MONTHS.map(({ month, revenue }, i) => {
    const last = i === MONTHS.length - 1;
    return {
      month,
      actual: revenue,
      forecast: last ? revenue : null,
      low: last ? revenue : null,
      high: last ? revenue : null,
    };
  }),
  ...AHEAD.map(({ month, ratio, spread }) => {
    const forecast = round100(november * ratio);
    return {
      month,
      actual: null,
      forecast,
      low: round100(forecast * (1 - spread)),
      high: round100(forecast * (1 + spread)),
    };
  }),
];

// ─── Product lines, a year apart ──────────────────────────────────────────────

/** Each product line's share of a November's revenue. */
const LINES = [
  { key: "gardens", label: "Gardens", before: 0.62, now: 0.6 },
  { key: "seedPods", label: "Seed pods", before: 0.17, now: 0.23 },
  { key: "lighting", label: "Lighting", before: 0.09, now: 0.09 },
  { key: "accessories", label: "Accessories", before: 0.08, now: 0.06 },
  { key: "sensors", label: "Sensors", before: 0.04, now: 0.02 },
];

export const LINE_SERIES = LINES.map(({ key, label }) => ({ key, label }));

const novemberBefore = totals(daysIn("2025-11-01", "2025-11-30")).revenue;

export const LINES_YEAR_ON_YEAR = [
  {
    month: "Nov 2025",
    ...Object.fromEntries(LINES.map((l) => [l.key, round100(novemberBefore * l.before)])),
  },
  {
    month: "Nov 2026",
    ...Object.fromEntries(LINES.map((l) => [l.key, round100(november * l.now)])),
  },
];

// ─── Units ────────────────────────────────────────────────────────────────────

/** Units sold this quarter, best-selling first. */
const UNITS: Record<string, number> = {
  "herb-pack": 2_140,
  "pod-2": 1_320,
  nutrients: 1_180,
  "salad-pack": 960,
  "light-bar": 540,
  "chili-pack": 410,
};

export const TOP_PRODUCTS = Object.entries(UNITS).map(([id, units]) => ({
  product: PRODUCTS.find((p) => p.id === id)!.name,
  units,
}));

// ─── Ratings, a quarter apart ─────────────────────────────────────────────────

/** Each best seller's average rating in Q3; Q4's is the one the shop shows now. */
const Q3_RATINGS: Record<string, number> = {
  "herb-pack": 4.7,
  "pod-2": 4.5,
  nutrients: 4.9,
  "salad-pack": 4.4,
  "light-bar": 4.1,
  "chili-pack": 4.6,
};

export const RATING_SERIES = [
  { key: "q3", label: "Q3" },
  { key: "q4", label: "Q4 so far" },
];

export const BEST_SELLER_RATINGS = Object.keys(UNITS).map((id) => {
  const product = PRODUCTS.find((p) => p.id === id)!;
  return { product: product.name, q3: Q3_RATINGS[id], q4: product.rating };
});

// ─── Costs ────────────────────────────────────────────────────────────────────

export const COST_SERIES = [
  { key: "goods", label: "Goods" },
  { key: "fulfilment", label: "Fulfilment" },
  { key: "ads", label: "Ads" },
  { key: "overheads", label: "Overheads" },
];

/**
 * The Overview's monthly costs in their parts: goods and fulfilment follow
 * revenue, overheads are flat, and ads are the rest, which is most of what
 * moves into the holidays.
 */
export const COSTS = MONTHS.map(({ month, revenue, costs }) => {
  const goods = round100(revenue * 0.32);
  const fulfilment = round100(revenue * 0.15);
  const overheads = 6_000;
  return { month, goods, fulfilment, ads: costs - goods - fulfilment - overheads, overheads };
});

// ─── Profit ───────────────────────────────────────────────────────────────────

const lastCosts = COSTS.at(-1)!;

/**
 * November from revenue to operating profit: each cost taken off in turn, with
 * the margin left after goods and fulfilment as a subtotal.
 */
export const NOVEMBER_PROFIT = [
  { line: "Revenue", amount: round100(november) },
  { line: "Goods", amount: -lastCosts.goods },
  { line: "Fulfilment", amount: -lastCosts.fulfilment },
  { line: "Gross margin", subtotal: true },
  { line: "Ads", amount: -lastCosts.ads },
  { line: "Overheads", amount: -lastCosts.overheads },
  { line: "Operating profit", subtotal: true },
];

// ─── Bought together ──────────────────────────────────────────────────────────

/** Every product, by its category: the nodes of what customers buy together. */
export const BUNDLE_PRODUCTS = PRODUCTS.map((p) => ({ product: p.name, category: p.category }));

/** Orders this quarter holding both products of a pair. */
const PAIRS: [string, string, number][] = [
  ["pod-2", "herb-pack", 420],
  ["pod-2", "nutrients", 380],
  ["herb-pack", "salad-pack", 310],
  ["pod-2", "salad-pack", 260],
  ["nutrients", "herb-pack", 240],
  ["herb-pack", "chili-pack", 180],
  ["pod-max", "herb-pack", 150],
  ["pod-max", "nutrients", 140],
  ["salad-pack", "chili-pack", 95],
  ["pod-2", "wall-kit", 90],
  ["light-bar", "planter", 70],
  ["pod-max", "wall-kit", 60],
  ["soil-sensor", "planter", 55],
  ["light-bar", "soil-sensor", 45],
  ["nutrients", "planter", 40],
];

const productName = (id: string) => PRODUCTS.find((p) => p.id === id)!.name;

export const BOUGHT_TOGETHER = PAIRS.map(([a, b, orders]) => ({
  a: productName(a),
  b: productName(b),
  orders,
}));
