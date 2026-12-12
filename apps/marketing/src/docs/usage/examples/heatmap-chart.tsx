import { HeatmapChart } from "@ui-organized/react-charts";
import { ORDER_HOURS, REGION_QUARTERS, TICKET_DAYS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const CHANGE = {
  label: "Revenue against last year",
  description: "By region and quarter",
  data: REGION_QUARTERS,
  x: "quarter",
  y: "region",
  yLabel: "Region",
  value: "change",
  valueLabel: "Change",
  valueLabels: true,
  valueFormat: { style: "percent", signDisplay: "exceptZero" },
  height: 200,
  locale: "en-US",
} as const;

const TICKETS = {
  label: "Tickets opened",
  description: "Last week, by part of the day",
  x: "part",
  y: "day",
  yLabel: "Day",
  value: "tickets",
  valueLabel: "Tickets",
  height: 220,
  locale: "en-US",
} as const;

export const heatmapChartExamples: UsageExampleSet = {
  scale: {
    layout: "padded",
    Do: () => <HeatmapChart {...CHANGE} colorScale="diverging" />,
    // The same changes on the sequential scale: West's -18% is the faintest cell.
    Dont: () => <HeatmapChart {...CHANGE} />,
  },

  missing: {
    layout: "padded",
    Do: () => <HeatmapChart {...TICKETS} data={TICKET_DAYS} />,
    // Wednesday's missing counts as 0: the faintest row, as if nobody wrote in.
    Dont: () => (
      <HeatmapChart
        {...TICKETS}
        data={TICKET_DAYS.map((row) => ({ ...row, tickets: row.tickets ?? 0 }))}
      />
    ),
  },

  labels: {
    layout: "padded",
    Do: () => <HeatmapChart {...TICKETS} data={TICKET_DAYS} valueLabels />,
    // 24 hours across a narrow card: no cell is wide enough for its value.
    Dont: () => (
      <HeatmapChart
        label="Orders by hour"
        description="Last week"
        data={ORDER_HOURS}
        x="hour"
        y="day"
        yLabel="Day"
        value="orders"
        valueLabel="Orders"
        valueLabels
        height={220}
        locale="en-US"
      />
    ),
  },
};
