/**
 * What the charts smoke apps must draw, for `scripts/smoke-charts.mjs`.
 *
 * The four libraries' apps render the same charts from the same data, so one
 * list checks all four. There are two apps per library:
 *
 * - `core`, the documented setup with a few charts. Its bundle size is the
 *   tree-shaking tripwire: it never grows when a chart is added elsewhere.
 * - `all`, which renders every chart. A new chart adds its figure here and its
 *   component to the four `all/` apps.
 *
 * A figure is found by its label, and each check counts what a selector
 * matches inside it. Unovis' class names carry a hash, so marks are matched by
 * the stable part (`[class*="-linePath"]`).
 */

/** Every framed chart with readouts is one tab stop, for the keyboard. */
const FOCUS = {
  name: "the keyboard can step through its readouts",
  selector: '.chart__focus[tabindex="0"][role="application"]',
  count: 1,
};

const LINE = {
  label: "Revenue by month",
  checks: [
    FOCUS,
    { name: "its legend lists its series", selector: ".chart__legend-item", count: 3 },
    { name: "its table has a row per month", selector: ".chart__table tbody tr", count: 6 },
    { name: "and a column per series", selector: ".chart__table thead th", count: 4 },
    {
      name: "Unovis drew one line per series",
      selector: '.chart__plot path[class*="-linePath"]',
      count: 3,
    },
  ],
};

/** The area chart carries a line, a band and an index line: every kind of reference. */
const AREA = {
  label: "Revenue and costs, month by month",
  checks: [
    FOCUS,
    { name: "each reference is drawn", selector: ".chart__plot .chart__reference", count: 3 },
    { name: "and labelled", selector: ".chart__plot .chart__reference text", count: 3 },
    { name: "and listed under the table", selector: ".chart__table tfoot tr", count: 3 },
    {
      name: "Unovis drew an area per series",
      selector: '.chart__plot [class*="-area-component"]',
      count: 2,
    },
  ],
};

const BAR = {
  label: "Revenue and costs",
  checks: [
    FOCUS,
    {
      name: "Unovis drew a stacked bar per series per month",
      selector: '.chart__plot path[class*="-bar"]',
      count: 12,
    },
  ],
};

const DONUT = {
  label: "Visits by channel",
  checks: [
    FOCUS,
    {
      name: "Unovis drew a slice per channel",
      selector: '.chart__plot path[class*="-segment"]',
      count: 3,
    },
  ],
};

/** Bubbles in groups: a point per row, sized, and a legend entry per group. */
const SCATTER = {
  label: "Revenue against ad spend",
  checks: [
    FOCUS,
    { name: "its legend lists its groups", selector: ".chart__legend-item", count: 3 },
    { name: "its table has a row per campaign", selector: ".chart__table tbody tr", count: 4 },
    {
      name: "Unovis drew a point per campaign",
      selector: '.chart__plot g[class*="-point"]:not([class*="-point-group"])',
      count: 4,
    },
  ],
};

/** Dumbbells: a row per store, a dot per year, joined from the least to the most. */
const DOT = {
  label: "Scores by store",
  checks: [
    FOCUS,
    { name: "its legend lists its series", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per store", selector: ".chart__table tbody tr", count: 3 },
    { name: "it drew a dot per store and year", selector: ".chart__plot .chart__dot", count: 6 },
    {
      name: "it joined each store's two dots",
      selector: ".chart__plot .chart__dot-connector",
      count: 3,
    },
  ],
};

/** Bars and a line on the left axis, refunds against a second axis on the right. */
const COMPOSED = {
  label: "Revenue, costs and refunds",
  checks: [
    FOCUS,
    { name: "its legend lists its series", selector: ".chart__legend-item", count: 3 },
    { name: "its table has a row per month", selector: ".chart__table tbody tr", count: 6 },
    {
      name: "Unovis drew a bar per month",
      selector: '.chart__plot [class*="-barGroup"]',
      count: 6,
    },
    {
      name: "and a line per line series",
      selector: '.chart__plot path[class*="-linePath"]',
      count: 2,
    },
    {
      name: "with a second axis on the right",
      selector: ".chart__plot .chart__axis-right",
      count: 1,
    },
  ],
};

/** June from revenue to profit: a bar per step, joined, with the profit standing on 0. */
const WATERFALL = {
  label: "Profit in June",
  checks: [
    FOCUS,
    {
      name: "its legend keys increases, decreases and totals",
      selector: ".chart__legend-item",
      count: 3,
    },
    { name: "its table has a row per step", selector: ".chart__table tbody tr", count: 4 },
    { name: "it drew a bar per step", selector: ".chart__plot .chart__waterfall-bar", count: 4 },
    {
      name: "joined each step to the next",
      selector: ".chart__plot .chart__waterfall-connector",
      count: 3,
    },
    { name: "and wrote each step's value", selector: ".chart__plot .chart__value-label", count: 4 },
  ],
};

/** June's sign-ups: a bar per stage, with the share of the one before between each pair. */
const FUNNEL = {
  label: "Sign-ups in June",
  checks: [
    FOCUS,
    { name: "its one series needs no legend", selector: ".chart__legend-item", count: 0 },
    { name: "its table has a row per stage", selector: ".chart__table tbody tr", count: 3 },
    { name: "it drew a bar per stage", selector: ".chart__plot .chart__funnel-bar", count: 3 },
    { name: "wrote each stage's value", selector: ".chart__plot .chart__value-label", count: 3 },
    {
      name: "and the share between each pair",
      selector: ".chart__plot .chart__funnel-rate",
      count: 2,
    },
  ],
};

/** Four days of a share's price: a candle per day, rises hollow and falls filled. */
const CANDLESTICK = {
  label: "Share price in June",
  checks: [
    FOCUS,
    { name: "its legend keys rises and falls", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per day", selector: ".chart__table tbody tr", count: 4 },
    { name: "it drew a candle per day", selector: ".chart__plot .chart__candle", count: 4 },
    {
      name: "and a wick through each",
      selector: ".chart__plot .chart__candle-wick",
      count: 4,
    },
  ],
};

/** Waits by day as box plots: a box and a median per day, and a dot for the one wait past the whiskers. */
const DISTRIBUTION = {
  label: "Waits by day",
  checks: [
    FOCUS,
    { name: "its one colour needs no legend", selector: ".chart__legend-item", count: 0 },
    { name: "its table has a row per day", selector: ".chart__table tbody tr", count: 2 },
    { name: "it drew a box per day", selector: ".chart__plot .chart__distribution-box", count: 2 },
    {
      name: "with a median across each",
      selector: ".chart__plot .chart__distribution-median",
      count: 2,
    },
    {
      name: "and a dot for the one wait past the whiskers",
      selector: ".chart__plot .chart__distribution-outlier",
      count: 1,
    },
  ],
};

/** Three countries' visits on the world: every country drawn, keyed by the scale. */
const MAP = {
  label: "Visits by country",
  checks: [
    FOCUS,
    { name: "it drew every country", selector: ".chart__plot .chart__map-area", count: 177 },
    { name: "its scale legend has every step", selector: ".chart__scale-step", count: 7 },
    { name: "its table has a row per country", selector: ".chart__table tbody tr", count: 3 },
  ],
};

/** Two releases scored on five measures: a polygon per release over a spoke per measure. */
const RADAR = {
  label: "Release scores",
  checks: [
    FOCUS,
    { name: "its legend lists its series", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per spoke", selector: ".chart__table tbody tr", count: 5 },
    { name: "it drew a spoke per row", selector: ".chart__plot .chart__radar-spoke", count: 5 },
    { name: "and a polygon per series", selector: ".chart__plot .chart__radar-area", count: 2 },
  ],
};

/** Orders in each part of the day, on the web and in the app: a bar per channel in a wedge per part. */
const RADIAL = {
  label: "Orders through the day",
  checks: [
    FOCUS,
    { name: "its legend lists its series", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per part", selector: ".chart__table tbody tr", count: 4 },
    { name: "it drew a wedge per row", selector: ".chart__plot .chart__radial-sector", count: 4 },
    { name: "and a bar per series in each", selector: ".chart__plot .chart__radial-bar", count: 8 },
  ],
};

/** Three goals, each a ring against its own target, over a track. */
const GAUGE = {
  label: "Today's goals",
  checks: [
    FOCUS,
    { name: "its legend lists its rings", selector: ".chart__legend-item", count: 3 },
    { name: "its table has a row per ring", selector: ".chart__table tbody tr", count: 3 },
    { name: "it drew a ring per row", selector: ".chart__plot .chart__gauge-ring", count: 3 },
    { name: "each over its track", selector: ".chart__plot .chart__gauge-track", count: 3 },
  ],
};

/** June's orders by what each came to: a bin per $10, the two channels stacked in each. */
const HISTOGRAM = {
  label: "Order values in June",
  checks: [
    FOCUS,
    { name: "its legend names both channels", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per bin", selector: ".chart__table tbody tr", count: 4 },
    { name: "it drew a group per bin", selector: ".chart__plot .chart__histogram-bin", count: 4 },
    {
      name: "and a bar for each channel with orders in a bin",
      selector: ".chart__plot .chart__histogram-bar",
      count: 6,
    },
  ],
};

/** June's visits to the pricing page: a bar per node and a band per flow. */
const SANKEY = {
  label: "Pricing page visits in June",
  checks: [
    FOCUS,
    {
      name: "its nodes are named on the plot, not in a legend",
      selector: ".chart__legend-item",
      count: 0,
    },
    { name: "its table has a row per flow", selector: ".chart__table tbody tr", count: 4 },
    { name: "it drew a bar per node", selector: ".chart__plot .chart__sankey-node", count: 5 },
    { name: "a band per flow", selector: ".chart__plot .chart__sankey-link", count: 4 },
    { name: "and named each node", selector: ".chart__plot .chart__sankey-label", count: 5 },
  ],
};

/** A studio's teams: a dot per team, joined to the one it reports to. */
const TREE = {
  label: "Teams by who they report to",
  checks: [
    FOCUS,
    { name: "its one series takes no legend", selector: ".chart__legend-item", count: 0 },
    { name: "its table has a row per team", selector: ".chart__table tbody tr", count: 5 },
    { name: "it drew a dot per team", selector: ".chart__plot .chart__tree-dot", count: 5 },
    {
      name: "a link per team that reports to one",
      selector: ".chart__plot .chart__tree-link",
      count: 4,
    },
    {
      name: "and named each team",
      selector: ".chart__plot .chart__tree-label:not(:empty)",
      count: 5,
    },
  ],
};

/** A support team's handoffs: a dot per person, coloured by shift, and a line per handoff. */
const NETWORK = {
  label: "Ticket handoffs in June",
  checks: [
    FOCUS,
    { name: "its legend has an entry per shift", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per person", selector: ".chart__table tbody tr", count: 4 },
    { name: "it drew a dot per person", selector: ".chart__plot .chart__network-dot", count: 4 },
    { name: "a line per handoff", selector: ".chart__plot .chart__network-link", count: 3 },
    {
      name: "and named each person",
      selector: ".chart__plot .chart__network-label:not(:empty)",
      count: 4,
    },
  ],
};

/** Visits by day and time of day: a cell per pair, Tuesday evening's missing, shaded on a scale. */
const HEATMAP = {
  label: "Visits by day",
  checks: [
    FOCUS,
    { name: "it keys its shades on a scale", selector: ".chart__scale", count: 1 },
    { name: "so it needs no series legend", selector: ".chart__legend-item", count: 0 },
    { name: "its table has a row per day", selector: ".chart__table tbody tr", count: 2 },
    { name: "it drew a cell per day and time", selector: ".chart__plot .chart__cell", count: 4 },
    {
      name: "and the missing one as an empty outline",
      selector: ".chart__plot .chart__cell-fill--empty",
      count: 1,
    },
  ],
};

/** Members by plan: a hundred squares shared among the plans, a legend entry each. */
const WAFFLE = {
  label: "Members by plan",
  checks: [
    FOCUS,
    { name: "its legend lists its plans", selector: ".chart__legend-item", count: 3 },
    { name: "its table has a row per plan", selector: ".chart__table tbody tr", count: 3 },
    { name: "it drew a hundred squares", selector: ".chart__plot .chart__waffle-cell", count: 100 },
  ],
};

/** A release plan: a bar per task, in its team's colour, a legend entry per team. */
const GANTT = {
  label: "Release plan",
  checks: [
    FOCUS,
    { name: "its legend lists its teams", selector: ".chart__legend-item", count: 2 },
    { name: "its table has a row per task", selector: ".chart__table tbody tr", count: 3 },
    { name: "it drew a bar per task", selector: ".chart__plot .chart__gantt-bar", count: 3 },
  ],
};

/** June's spend by team: a tile per team, in its department's colour. */
const TREEMAP = {
  label: "Spend by team in June",
  checks: [
    FOCUS,
    { name: "its legend lists the departments", selector: ".chart__legend-item", count: 2 },
    {
      name: "its table has a row per department and team",
      selector: ".chart__table tbody tr",
      count: 5,
    },
    { name: "it drew a tile per team", selector: ".chart__plot .chart__treemap-tile", count: 3 },
  ],
};

/** The same spend as rings: an arc per department and per team. */
const SUNBURST = {
  label: "Spend by team in July",
  checks: [
    FOCUS,
    { name: "its legend lists the departments", selector: ".chart__legend-item", count: 2 },
    {
      name: "its table has a row per department and team",
      selector: ".chart__table tbody tr",
      count: 5,
    },
    {
      name: "it drew an arc per department and team",
      selector: ".chart__plot .chart__sunburst-arc",
      count: 5,
    },
  ],
};

/** Costs and refunds as a marimekko: a column per month, a cell per series in each. */
const MARIMEKKO = {
  label: "Costs and refunds by month",
  checks: [
    FOCUS,
    { name: "its legend lists both series", selector: ".chart__legend-item", count: 2 },
    {
      name: "its table has a row per month and series",
      selector: ".chart__table tbody tr",
      count: 12,
    },
    {
      name: "it drew a cell per month and series",
      selector: ".chart__plot .chart__marimekko-cell",
      count: 12,
    },
  ],
};

/** Charts with no frame, checked by the name they are read by. */
const SPARKLINE = {
  name: "the sparkline in the Stat is named with its trend",
  selector: ".sparkline",
  attribute: "aria-label",
  matches: /^Revenue, last 6 months, rising from 120 to 190 over 6 points$/,
};

export const EXPECT = {
  core: { figures: [LINE, BAR, DONUT], images: [SPARKLINE] },
  all: {
    figures: [
      LINE,
      AREA,
      BAR,
      DONUT,
      SCATTER,
      DOT,
      COMPOSED,
      WATERFALL,
      FUNNEL,
      CANDLESTICK,
      DISTRIBUTION,
      MAP,
      RADAR,
      RADIAL,
      GAUGE,
      HISTOGRAM,
      SANKEY,
      TREE,
      NETWORK,
      HEATMAP,
      WAFFLE,
      GANTT,
      TREEMAP,
      SUNBURST,
      MARIMEKKO,
    ],
    images: [SPARKLINE],
  },
};
