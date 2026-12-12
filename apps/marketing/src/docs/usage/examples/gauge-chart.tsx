import { BarChart, GaugeChart } from "@ui-organized/react-charts";
import { CHANNEL_REVENUE, TEAM_DAY, TEAM_WEEK } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const GOALS = {
  label: "Today's goals",
  description: "Each against its own target",
  index: "goal",
  indexLabel: "Goal",
  value: "done",
  valueLabel: "Done",
  max: "target",
  maxLabel: "Target",
  shape: "ring",
  height: 240,
  locale: "en-US",
} as const;

const ORDERS = {
  label: "Orders packed today",
  data: [{ measure: "Orders packed", done: 412, target: 500 }],
  index: "measure",
  value: "done",
  valueLabel: "Packed",
  height: 200,
  locale: "en-US",
} as const;

const USD_THOUSANDS = {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
} as const;

export const gaugeChartExamples: UsageExampleSet = {
  target: {
    layout: "padded",
    Do: () => (
      <GaugeChart
        {...ORDERS}
        description="Against a target of 500"
        max="target"
        maxLabel="Target"
      />
    ),
    // No maximum: the track stands for 100, so 412 orders fill it and more.
    Dont: () => <GaugeChart {...ORDERS} description="Out of 100, by default" />,
  },

  rings: {
    layout: "padded",
    Do: () => <GaugeChart {...GOALS} data={TEAM_DAY} />,
    // Six rings: each thinner, the innermost half the length of the outermost.
    Dont: () => <GaugeChart {...GOALS} label="This week's goals" data={TEAM_WEEK} />,
  },

  compare: {
    layout: "padded",
    Do: () => (
      <BarChart
        label="Revenue by channel"
        description="This quarter, in thousands of dollars"
        data={CHANNEL_REVENUE}
        index="channel"
        indexLabel="Channel"
        series={[{ key: "revenue", label: "Revenue" }]}
        valueFormat={USD_THOUSANDS}
        height={200}
        locale="en-US"
      />
    ),
    // Each channel a ring against the same $50K: the outer arcs run longer at the same share.
    Dont: () => (
      <GaugeChart
        label="Revenue by channel"
        description="This quarter, against $50K each"
        data={CHANNEL_REVENUE}
        index="channel"
        indexLabel="Channel"
        value="revenue"
        valueLabel="Revenue"
        max={50}
        shape="ring"
        valueFormat={USD_THOUSANDS}
        height={240}
        locale="en-US"
      />
    ),
  },
};
