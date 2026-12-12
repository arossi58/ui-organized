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
