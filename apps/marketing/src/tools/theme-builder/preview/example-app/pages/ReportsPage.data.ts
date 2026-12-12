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

/**
 * What Mossway pays its supplier for a tonne of peat-free compost, month by
 * month: each month's first and last price, and the highest and lowest
 * between. Spring's demand drives it up; the autumn glut brings it back.
 */
export const COMPOST_PRICE = [
  { month: "Dec", open: 186, high: 191, low: 182, close: 189 },
  { month: "Jan", open: 189, high: 197, low: 187, close: 195 },
  { month: "Feb", open: 195, high: 208, low: 193, close: 206 },
  { month: "Mar", open: 206, high: 224, low: 204, close: 221 },
  { month: "Apr", open: 221, high: 236, low: 217, close: 229 },
  { month: "May", open: 229, high: 233, low: 214, close: 218 },
  { month: "Jun", open: 218, high: 222, low: 207, close: 211 },
  { month: "Jul", open: 211, high: 216, low: 203, close: 213 },
  { month: "Aug", open: 213, high: 215, low: 198, close: 201 },
  { month: "Sep", open: 201, high: 204, low: 189, close: 192 },
  { month: "Oct", open: 192, high: 199, low: 186, close: 197 },
  { month: "Nov", open: 197, high: 202, low: 190, close: 194 },
];

// ─── The year round ───────────────────────────────────────────────────────────

/**
 * Units sold in each month of the year, last year beside this one, round a
 * dial so December sits beside January: the holiday peak, the summer lull.
 * This year runs to November.
 */
export const SEASON = [
  { month: "Jan", last: 1_840, now: 2_310 },
  { month: "Feb", last: 1_620, now: 2_050 },
  { month: "Mar", last: 1_980, now: 2_420 },
  { month: "Apr", last: 2_150, now: 2_690 },
  { month: "May", last: 2_060, now: 2_580 },
  { month: "Jun", last: 1_710, now: 2_240 },
  { month: "Jul", last: 1_530, now: 1_990 },
  { month: "Aug", last: 1_660, now: 2_120 },
  { month: "Sep", last: 2_240, now: 2_830 },
  { month: "Oct", last: 2_870, now: 3_460 },
  { month: "Nov", last: 3_920, now: 4_610 },
  { month: "Dec", last: 4_480, now: null },
];

export const SEASON_SERIES = [
  { key: "last", label: "2025" },
  { key: "now", label: "2026" },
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

// ─── Delivery ─────────────────────────────────────────────────────────────────

/** November's orders by how they reached the customer, largest first. */
export const DELIVERY_MIX = [
  { method: "Standard", orders: 2_418 },
  { method: "Express", orders: 1_036 },
  { method: "Click and collect", orders: 512 },
  { method: "Same day", orders: 221 },
];

// ─── Revenue by product ───────────────────────────────────────────────────────

/** How each line's November revenue splits across its products. */
const PRODUCT_SHARES: Record<string, number> = {
  "pod-2": 0.7,
  "pod-max": 0.3,
  "herb-pack": 0.5,
  "salad-pack": 0.3,
  "chili-pack": 0.2,
  "light-bar": 1,
  nutrients: 0.55,
  planter: 0.3,
  "wall-kit": 0.15,
  "soil-sensor": 1,
};

/**
 * November's revenue by product line and product, as a hierarchy's flat rows:
 * each line's share from the year-apart chart, split across its products.
 */
export const NOVEMBER_BY_PRODUCT = LINES.flatMap((line) => [
  { item: line.label },
  ...PRODUCTS.filter((p) => p.category === line.label).map((p) => ({
    item: p.name,
    parent: line.label,
    revenue: round100(november * line.now * PRODUCT_SHARES[p.id]!),
  })),
]);

// ─── Costs in their parts ─────────────────────────────────────────────────────

/** How each of November's costs splits into its parts. */
const COST_PARTS: Record<string, Record<string, number>> = {
  goods: { Hardware: 0.55, "Seeds and plants": 0.3, Packaging: 0.15 },
  fulfilment: { Shipping: 0.6, Warehouse: 0.3, Returns: 0.1 },
  ads: { Search: 0.45, Social: 0.35, Partners: 0.2 },
  overheads: { Staff: 0.6, Software: 0.25, Rent: 0.15 },
};

/**
 * November's costs by type and part, as a hierarchy's flat rows: each type
 * from the costs chart, split across its parts.
 */
export const NOVEMBER_COSTS = COST_SERIES.flatMap(({ key, label }) => [
  { cost: label },
  ...Object.entries(COST_PARTS[key]!).map(([part, share]) => ({
    cost: part,
    parent: label,
    amount: round100(Number(lastCosts[key as keyof typeof lastCosts]) * share),
  })),
]);

// ─── Channels by product line ─────────────────────────────────────────────────

/**
 * How each smaller channel's November revenue splits across the product
 * lines. The online store's is what they leave of each line's November total,
 * so the lines add up to the year-apart chart's.
 */
const CHANNEL_LINES: [SalesChannel, Record<string, number>][] = [
  ["Marketplace", { gardens: 0.5, seedPods: 0.3, lighting: 0.1, accessories: 0.07, sensors: 0.03 }],
  ["Retail", { gardens: 0.7, seedPods: 0.1, lighting: 0.08, accessories: 0.1, sensors: 0.02 }],
  ["Wholesale", { gardens: 0.4, seedPods: 0.45, lighting: 0.1, accessories: 0.05, sensors: 0 }],
];

const novemberByChannel = totals(daysIn(...monthSpan("2026-11"))).byChannel;

const smallerChannels = CHANNEL_LINES.map(([channel, shares]) => ({
  channel,
  lines: Object.fromEntries(
    LINES.map((l) => [l.key, round100(novemberByChannel[channel] * (shares[l.key] ?? 0))]),
  ),
}));

/**
 * November's revenue by channel, biggest first, and by product line within
 * each: a marimekko's columns and cells.
 */
export const NOVEMBER_CHANNEL_LINES = [
  {
    channel: "Online store",
    ...Object.fromEntries(
      LINES.map((l) => [
        l.key,
        round100(november * l.now) -
          smallerChannels.reduce((sum, { lines }) => sum + lines[l.key]!, 0),
      ]),
    ),
  },
  ...smallerChannels.map(({ channel, lines }) => ({ channel, ...lines })),
];
