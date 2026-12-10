import { AreaChart } from "@ui-organized/react-charts";
import { QUARTERS, WEEKS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

export const areaChartExamples: UsageExampleSet = {
  series: {
    layout: "padded",
    // The same four series, stacked as solid bands: each keeps its colour.
    Do: () => (
      <AreaChart
        label="Spend by quarter"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "costs", label: "Costs" },
          { key: "tax", label: "Tax" },
          { key: "refunds", label: "Refunds" },
          { key: "fees", label: "Fees" },
        ]}
        layout="stacked"
        height={160}
        locale="en-US"
      />
    ),
    // Four overlapping washes blend into one grey block.
    Dont: () => (
      <AreaChart
        label="Spend by quarter"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "costs", label: "Costs" },
          { key: "tax", label: "Tax" },
          { key: "refunds", label: "Refunds" },
          { key: "fees", label: "Fees" },
        ]}
        height={160}
        locale="en-US"
      />
    ),
  },

  baseline: {
    layout: "padded",
    Do: () => (
      <AreaChart
        label="Weekly visits"
        data={WEEKS}
        index="week"
        series={[{ key: "visits", label: "Visits" }]}
        height={160}
        locale="en-US"
      />
    ),
    // Starting the axis at 1,100 turns a gentle rise into a cliff.
    Dont: () => (
      <AreaChart
        label="Weekly visits"
        data={WEEKS}
        index="week"
        series={[{ key: "visits", label: "Visits" }]}
        yDomain={[1_100, undefined]}
        height={160}
        locale="en-US"
      />
    ),
  },
};
