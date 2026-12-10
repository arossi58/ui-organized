import { LineChart } from "@ui-organized/react-charts";
import { QUARTERS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const USD_K = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;

export const lineChartExamples: UsageExampleSet = {
  label: {
    layout: "padded",
    Do: () => (
      <LineChart
        label="Revenue by quarter"
        description="2026, thousands of US dollars"
        data={QUARTERS}
        index="quarter"
        series={[{ key: "revenue", label: "Revenue" }]}
        height={160}
        locale="en-US"
      />
    ),
    // Nothing says what is plotted, or over what span.
    Dont: () => (
      <LineChart
        label="Chart"
        data={QUARTERS}
        index="quarter"
        series={[{ key: "revenue", label: "Revenue" }]}
        height={160}
        locale="en-US"
      />
    ),
  },

  series: {
    layout: "padded",
    Do: () => (
      <LineChart
        label="Revenue and costs"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "costs", label: "Costs" },
        ]}
        height={160}
        locale="en-US"
      />
    ),
    // Six lines at very different scales: the small ones flatten into a tangle.
    Dont: () => (
      <LineChart
        label="Everything by quarter"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "costs", label: "Costs" },
          { key: "refunds", label: "Refunds" },
          { key: "fees", label: "Fees" },
          { key: "tax", label: "Tax" },
          { key: "other", label: "Other" },
        ]}
        height={160}
        locale="en-US"
      />
    ),
  },

  format: {
    layout: "padded",
    Do: () => (
      <LineChart
        label="Revenue by quarter"
        data={QUARTERS.map((q) => ({ ...q, revenue: q.revenue * 1000 }))}
        index="quarter"
        series={[{ key: "revenue", label: "Revenue" }]}
        valueFormat={USD_K}
        height={160}
        locale="en-US"
      />
    ),
    // Bare numbers: thousands of what?
    Dont: () => (
      <LineChart
        label="Revenue by quarter"
        data={QUARTERS}
        index="quarter"
        series={[{ key: "revenue", label: "Revenue" }]}
        height={160}
        locale="en-US"
      />
    ),
  },

  reference: {
    layout: "padded",
    Do: () => (
      <LineChart
        label="Revenue by quarter"
        description="2026, thousands of US dollars"
        data={QUARTERS}
        index="quarter"
        series={[{ key: "revenue", label: "Revenue" }]}
        references={[{ label: "Target", value: 250 }]}
        height={160}
        locale="en-US"
      />
    ),
    // The target drawn as data: a second colour, a legend entry and a readout row for a flat line.
    Dont: () => (
      <LineChart
        label="Revenue by quarter"
        description="2026, thousands of US dollars"
        data={QUARTERS.map((q) => ({ ...q, target: 250 }))}
        index="quarter"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "target", label: "Target" },
        ]}
        height={160}
        locale="en-US"
      />
    ),
  },
};
