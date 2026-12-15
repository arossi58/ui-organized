import { BarChart } from "@ui-organized/react-charts";
import { PLANS, QUARTERS, WEEKS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const REGIONS = [
  { region: "North America", seats: 4_200 },
  { region: "Asia Pacific", seats: 2_900 },
  { region: "Latin America", seats: 1_300 },
];

export const barChartExamples: UsageExampleSet = {
  layout: {
    layout: "padded",
    Do: () => (
      <BarChart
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
    // Costs float on top of revenue, so they cannot be compared to it.
    Dont: () => (
      <BarChart
        label="Revenue and costs"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "costs", label: "Costs" },
        ]}
        layout="stacked"
        height={160}
        locale="en-US"
      />
    ),
  },

  orientation: {
    layout: "padded",
    Do: () => (
      <BarChart
        label="Seats by region"
        data={REGIONS}
        index="region"
        series={[{ key: "seats", label: "Seats" }]}
        orientation="horizontal"
        height={160}
        locale="en-US"
      />
    ),
    // Long names squeezed under narrow columns.
    Dont: () => (
      <BarChart
        label="Seats by region"
        data={REGIONS}
        index="region"
        series={[{ key: "seats", label: "Seats" }]}
        height={160}
        locale="en-US"
      />
    ),
  },

  labels: {
    layout: "padded",
    Do: () => (
      <BarChart
        label="Seats by region"
        data={REGIONS}
        index="region"
        series={[{ key: "seats", label: "Seats" }]}
        orientation="horizontal"
        valueLabels
        height={160}
        locale="en-US"
      />
    ),
    // Twelve thin columns: the labels crowd, and some are left out.
    Dont: () => (
      <BarChart
        label="Weekly visits"
        data={WEEKS}
        index="week"
        series={[{ key: "visits", label: "Visits" }]}
        valueLabels
        height={160}
        locale="en-US"
      />
    ),
  },

  order: {
    layout: "padded",
    Do: () => (
      <BarChart
        label="Seats by plan"
        data={PLANS}
        index="plan"
        series={[{ key: "seats", label: "Seats" }]}
        height={160}
        locale="en-US"
      />
    ),
    // No order, so the reader has to scan for the largest.
    Dont: () => (
      <BarChart
        label="Seats by plan"
        data={[PLANS[1]!, PLANS[2]!, PLANS[0]!]}
        index="plan"
        series={[{ key: "seats", label: "Seats" }]}
        height={160}
        locale="en-US"
      />
    ),
  },

  palette: {
    layout: "padded",
    Do: () => (
      <BarChart
        label="Revenue and costs"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "costs", label: "Costs" },
        ]}
        palette="brand"
        height={160}
        locale="en-US"
      />
    ),
    // Six series: fees and tax leave the brand's shades for the categorical palette,
    // so the chart no longer reads as the brand.
    Dont: () => (
      <BarChart
        label="Revenue and deductions"
        data={QUARTERS}
        index="quarter"
        series={[
          { key: "revenue", label: "Revenue" },
          { key: "costs", label: "Costs" },
          { key: "refunds", label: "Refunds" },
          { key: "other", label: "Discounts" },
          { key: "fees", label: "Fees" },
          { key: "tax", label: "Tax" },
        ]}
        palette="brand"
        height={160}
        locale="en-US"
      />
    ),
  },
};
