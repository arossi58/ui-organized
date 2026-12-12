import { MarimekkoChart } from "@ui-organized/react-charts";
import {
  CHANNEL_LINE_SALES,
  CHANNEL_SALES,
  MANY_PRODUCT_LINES,
  PRODUCT_LINES,
  QUARTER_SALES,
  STORE_SALES,
} from "./chartSamples";
import type { UsageExampleSet } from "./types";

const USD = { style: "currency", currency: "USD", notation: "compact" } as const;

const REVENUE = {
  label: "Revenue by channel",
  description: "This year, by product line",
  index: "channel",
  indexLabel: "Channel",
  seriesLabel: "Product line",
  valueLabel: "Revenue",
  valueFormat: USD,
  height: 260,
  locale: "en-US",
} as const;

export const marimekkoChartExamples: UsageExampleSet = {
  widths: {
    layout: "padded",
    Do: () => <MarimekkoChart {...REVENUE} data={CHANNEL_SALES} series={PRODUCT_LINES} />,
    // Four quarters of about the same revenue: every column the same width.
    Dont: () => (
      <MarimekkoChart
        {...REVENUE}
        label="Revenue by quarter"
        index="quarter"
        indexLabel="Quarter"
        data={QUARTER_SALES}
        series={PRODUCT_LINES}
      />
    ),
  },

  columns: {
    layout: "padded",
    Do: () => <MarimekkoChart {...REVENUE} data={CHANNEL_SALES} series={PRODUCT_LINES} />,
    // Fourteen stores, most of them slivers with no room for a name.
    Dont: () => (
      <MarimekkoChart
        {...REVENUE}
        label="Revenue by store"
        indexLabel="Store"
        data={STORE_SALES}
        series={PRODUCT_LINES}
      />
    ),
  },

  series: {
    layout: "padded",
    Do: () => <MarimekkoChart {...REVENUE} data={CHANNEL_SALES} series={PRODUCT_LINES} />,
    // Eight lines in every column: thin cells, and colours too close to tell apart.
    Dont: () => (
      <MarimekkoChart {...REVENUE} data={CHANNEL_LINE_SALES} series={MANY_PRODUCT_LINES} />
    ),
  },
};
