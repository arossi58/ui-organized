import { DotChart } from "@ui-organized/react-charts";
import { PRODUCTS, STORE_SERIES, STORES } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const STORE_SCORES = {
  data: STORES,
  index: "store",
  indexLabel: "Store",
  series: STORE_SERIES,
  height: 200,
  locale: "en-US",
} as const;

const UNITS = [{ key: "units", label: "Units sold" }];

export const dotChartExamples: UsageExampleSet = {
  dumbbell: {
    layout: "padded",
    Do: () => (
      <DotChart
        label="Change in satisfaction by store"
        description="Out of 100, last year to this"
        {...STORE_SCORES}
        variant="dumbbell"
      />
    ),
    // The same scores as loose dots: each row's pair has to be found by colour.
    Dont: () => (
      <DotChart
        label="Change in satisfaction by store"
        description="Out of 100, last year to this"
        {...STORE_SCORES}
      />
    ),
  },

  lollipop: {
    layout: "padded",
    Do: () => (
      <DotChart
        label="Units sold by product"
        data={PRODUCTS}
        index="product"
        series={UNITS}
        variant="lollipop"
        height={220}
        locale="en-US"
      />
    ),
    // Scores from 71 to 88 on stems from zero: every stem is nearly the same length.
    Dont: () => (
      <DotChart
        label="Satisfaction by store, this year"
        {...STORE_SCORES}
        series={[STORE_SERIES[1]!]}
        variant="lollipop"
      />
    ),
  },

  orientation: {
    layout: "padded",
    Do: () => (
      <DotChart
        label="Units sold by product"
        data={PRODUCTS}
        index="product"
        series={UNITS}
        variant="lollipop"
        height={220}
        locale="en-US"
      />
    ),
    // Upright rows: six product names squeezed under the plot, half of them dropped.
    Dont: () => (
      <DotChart
        label="Units sold by product"
        data={PRODUCTS}
        index="product"
        series={UNITS}
        variant="lollipop"
        orientation="vertical"
        height={220}
        locale="en-US"
      />
    ),
  },
};
