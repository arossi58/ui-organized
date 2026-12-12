import { RadialChart } from "@ui-organized/react-charts";
import {
  HOURLY_CHANNEL_SERIES,
  HOURLY_CHANNELS,
  HOURLY_TICKET_SERIES,
  HOURLY_TICKETS,
  HOURLY_TICKETS_LONG,
  PRODUCT_TICKETS,
} from "./chartSamples";
import type { UsageExampleSet } from "./types";

const TICKETS = {
  label: "Support tickets by hour",
  description: "Average tickets opened in each hour",
  index: "hour",
  indexLabel: "Hour",
  series: HOURLY_TICKET_SERIES,
  height: 280,
  locale: "en-US",
} as const;

export const radialChartExamples: UsageExampleSet = {
  cycle: {
    layout: "padded",
    Do: () => <RadialChart {...TICKETS} data={HOURLY_TICKETS} />,
    // Products have no order that wraps round: the dial puts Sign-in beside Billing for no reason.
    Dont: () => (
      <RadialChart
        {...TICKETS}
        label="Support tickets by product"
        description="Tickets opened this week"
        index="product"
        indexLabel="Product"
        data={PRODUCT_TICKETS}
      />
    ),
  },

  series: {
    layout: "padded",
    Do: () => <RadialChart {...TICKETS} data={HOURLY_TICKETS} />,
    // Four channels' bars in each hour's wedge: each one a sliver.
    Dont: () => (
      <RadialChart
        {...TICKETS}
        label="Support tickets by hour and channel"
        data={HOURLY_CHANNELS}
        series={HOURLY_CHANNEL_SERIES}
      />
    ),
  },

  names: {
    layout: "padded",
    Do: () => <RadialChart {...TICKETS} data={HOURLY_TICKETS} />,
    // Every hour named in full: only some names fit, and the dial shrinks inside them.
    Dont: () => <RadialChart {...TICKETS} data={HOURLY_TICKETS_LONG} />,
  },
};
