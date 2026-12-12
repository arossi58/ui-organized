import { HistogramChart } from "@ui-organized/react-charts";
import { ORDER_VALUES } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const ORDERS = {
  label: "Order values in November",
  description: "240 orders, by what each came to",
  data: ORDER_VALUES,
  value: "value",
  valueLabel: "Order value",
  measureLabel: "Orders",
  valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
  height: 220,
  locale: "en-US",
} as const;

// Without `measureLabel`, so each variant names its own axis: Count, Density or
// Share at or below.
const BY_CHANNEL = {
  label: ORDERS.label,
  description: "Orders on the web and in the shop",
  data: ORDER_VALUES,
  value: "value",
  valueLabel: "Order value",
  group: "channel",
  valueFormat: ORDERS.valueFormat,
  height: 220,
  locale: "en-US",
} as const;

export const histogramChartExamples: UsageExampleSet = {
  bins: {
    layout: "padded",
    Do: () => <HistogramChart {...ORDERS} />,
    // About three bins: the peak and most of the tail share the first bar.
    Dont: () => <HistogramChart {...ORDERS} bins={3} />,
  },

  variant: {
    layout: "padded",
    Do: () => <HistogramChart {...BY_CHANNEL} variant="density" />,
    // Shop's bars stand on Web's, so their shape starts at a different height in every bin.
    Dont: () => <HistogramChart {...BY_CHANNEL} measureLabel="Orders" />,
  },

  ecdf: {
    layout: "padded",
    Do: () => <HistogramChart {...BY_CHANNEL} variant="ecdf" />,
    // The share under $50 is the first five bars added up, then divided by them all.
    Dont: () => <HistogramChart {...BY_CHANNEL} measureLabel="Orders" bins={{ width: 10 }} />,
  },
};
