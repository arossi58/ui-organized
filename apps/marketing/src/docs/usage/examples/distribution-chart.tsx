import { DistributionChart } from "@ui-organized/react-charts";
import { DELIVERIES, MANY_REVIEWS, REPLIES, REPLIES_AS_CLOSED, REVIEWS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const HOURS = {
  style: "unit",
  unit: "hour",
  unitDisplay: "short",
  maximumFractionDigits: 1,
} as const;
const MINUTES = {
  style: "unit",
  unit: "minute",
  unitDisplay: "short",
  maximumFractionDigits: 0,
} as const;

const DELIVERY = {
  label: "Time to delivery",
  description: "Last month's orders, by warehouse",
  data: DELIVERIES,
  index: "warehouse",
  indexLabel: "Warehouse",
  value: "hours",
  valueLabel: "Hours",
  valueFormat: HOURS,
  height: 220,
  locale: "en-US",
} as const;

const REVIEW = {
  label: "Time to a first review",
  description: "Pull requests, by team",
  index: "team",
  indexLabel: "Team",
  value: "hours",
  valueLabel: "Hours",
  valueFormat: HOURS,
  variant: "beeswarm",
  height: 220,
  locale: "en-US",
} as const;

const REPLY = {
  label: "Time to a first reply",
  description: "Tickets, by the day they came in",
  index: "day",
  indexLabel: "Day",
  value: "minutes",
  valueLabel: "Minutes",
  valueFormat: MINUTES,
  height: 220,
  locale: "en-US",
} as const;

export const distributionChartExamples: UsageExampleSet = {
  shape: {
    layout: "padded",
    Do: () => <DistributionChart {...DELIVERY} variant="violin" />,
    // Each box runs from the same-day hump to the next-day one, across hours no order took.
    Dont: () => <DistributionChart {...DELIVERY} />,
  },

  beeswarm: {
    layout: "padded",
    Do: () => <DistributionChart {...REVIEW} data={REVIEWS} />,
    // 300 dots a team: the swarm is squeezed into its column, and the dots overlap.
    Dont: () => <DistributionChart {...REVIEW} data={MANY_REVIEWS} />,
  },

  order: {
    layout: "padded",
    Do: () => <DistributionChart {...REPLY} data={REPLIES} />,
    // The same replies in the order the tickets were closed: the climb to the weekend is lost.
    Dont: () => <DistributionChart {...REPLY} data={REPLIES_AS_CLOSED} />,
  },
};
