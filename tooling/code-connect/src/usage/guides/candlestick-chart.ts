import type { UsageGuide } from "../types.js";
import { ZOOM_CHART_ACCESSIBILITY, ZOOM_GUIDANCE } from "./line-chart.js";

export const candlestickChartUsage: UsageGuide = {
  slug: "candlestick-chart",
  codeName: "CandlestickChart",
  summary:
    "How a price moved in each period: a candle per row, its body from the open to the close and its wick from the low to the high. A candle that rose is hollow and one that fell is filled. The readout gives each period's change and its four prices, and the table lists them all.",
  useWhen: [
    "Readers trade or watch a price and need each period's open, high, low and close, not only where it ended.",
    "The range within each period matters as much as the trend, such as a volatile week inside a steady month.",
    "Periods are regular trading sessions, days or weeks, in order.",
    "A long run of periods, where the reader picks the stretch to read closely: turn on zoom.",
  ],
  avoid: [
    {
      text: "For a single value per period, such as a daily closing price or revenue by month.",
      instead: ["line-chart", "bar-chart"],
    },
    {
      text: "For readers who don't read markets, who need the trend more than each period's range.",
      instead: ["line-chart"],
    },
  ],
  guidance: [
    {
      do: "Give each period its four prices, so its wick shows how far the price ranged around the open and close.",
      dont: "Chart a closing price alone as candles: with no range, every candle is a flat line.",
      example: "ranges",
    },
    {
      do: "Leave the value axis to the data, so it starts near the lowest price and the moves are clear.",
      dont: "Fix the axis at 0 for prices far above it, which flattens every candle into a dash.",
      example: "axis",
    },
    {
      do: "Keep to a few dozen periods, so each candle is wide enough to be hollow or filled.",
      dont: "Squeeze a year of days into a small chart, where the candles are too thin to tell apart and a line reads better.",
      example: "density",
    },
    ZOOM_GUIDANCE,
  ],
  accessibility: ZOOM_CHART_ACCESSIBILITY,
  content: [
    'Name the period and the units in the description, such as "March 2026, daily, US dollars".',
    "Give `valueFormat` the price's currency and cents; the axis leaves the cents off whole ticks.",
    'Name the kinds in readers\' words with `upLabel` and `downLabel`, such as "Gain" and "Loss".',
  ],
  related: [
    {
      slug: "line-chart",
      when: "one value per period tells the story, or readers need the trend.",
    },
    { slug: "bar-chart", when: "each period has one value, such as volume, to compare." },
  ],
};
