import { ComposedChart } from "@ui-organized/react-charts";
import { QUARTERS, SIGNUPS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;

const VISITS_AND_RATE = {
  label: "Visits and sign-up rate",
  description: "By week",
  data: SIGNUPS,
  index: "week",
  indexLabel: "Week",
  height: 220,
  locale: "en-US",
} as const;

const REVENUE_AND_COSTS = {
  label: "Revenue and costs",
  description: "Thousands of US dollars, by quarter",
  data: QUARTERS,
  index: "quarter",
  indexLabel: "Quarter",
  height: 220,
  locale: "en-US",
} as const;

export const composedChartExamples: UsageExampleSet = {
  "secondary-axis": {
    layout: "padded",
    Do: () => (
      <ComposedChart
        {...VISITS_AND_RATE}
        series={[
          { key: "visits", label: "Visits", type: "bar" },
          { key: "rate", label: "Sign-up rate", type: "line", axis: "secondary" },
        ]}
        secondaryValueFormat={PERCENT}
      />
    ),
    // A rate of 4% against an axis of 1,500 visits: a flat line on the floor.
    Dont: () => (
      <ComposedChart
        {...VISITS_AND_RATE}
        series={[
          { key: "visits", label: "Visits", type: "bar" },
          { key: "rate", label: "Sign-up rate", type: "line" },
        ]}
      />
    ),
  },

  "one-axis": {
    layout: "padded",
    Do: () => (
      <ComposedChart
        {...REVENUE_AND_COSTS}
        series={[
          { key: "revenue", label: "Revenue", type: "bar" },
          { key: "costs", label: "Costs", type: "line" },
        ]}
      />
    ),
    // Costs on a right axis of their own reach as high as revenue, though they are half of it.
    Dont: () => (
      <ComposedChart
        {...REVENUE_AND_COSTS}
        series={[
          { key: "revenue", label: "Revenue", type: "bar" },
          { key: "costs", label: "Costs", type: "line", axis: "secondary" },
        ]}
      />
    ),
  },

  marks: {
    layout: "padded",
    Do: () => (
      <ComposedChart
        {...VISITS_AND_RATE}
        series={[
          { key: "visits", label: "Visits", type: "bar" },
          { key: "rate", label: "Sign-up rate", type: "line", axis: "secondary" },
        ]}
        secondaryValueFormat={PERCENT}
      />
    ),
    // Two bars a week, one for a count and one for a rate, read as one kind of thing.
    Dont: () => (
      <ComposedChart
        {...VISITS_AND_RATE}
        series={[
          { key: "visits", label: "Visits", type: "bar" },
          { key: "rate", label: "Sign-up rate", type: "bar", axis: "secondary" },
        ]}
        secondaryValueFormat={PERCENT}
      />
    ),
  },
};
