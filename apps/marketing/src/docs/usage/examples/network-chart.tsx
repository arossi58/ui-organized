import { NetworkChart } from "@ui-organized/react-charts";
import {
  SUPPORT_CROWD,
  SUPPORT_CROWD_HANDOFFS,
  SUPPORT_HANDOFFS,
  SUPPORT_PEOPLE,
} from "./chartSamples";
import type { UsageExampleSet } from "./types";

const HANDOFFS = {
  label: "Ticket handoffs in November",
  description: "Each person by shift, joined to everyone they handed tickets to",
  index: "name",
  source: "from",
  target: "to",
  value: "tickets",
  indexLabel: "Person",
  groupLabel: "Shift",
  valueLabel: "Tickets",
  height: 260,
  locale: "en-US",
} as const;

export const networkChartExamples: UsageExampleSet = {
  groups: {
    layout: "padded",
    Do: () => (
      <NetworkChart {...HANDOFFS} data={SUPPORT_PEOPLE} links={SUPPORT_HANDOFFS} group="shift" />
    ),
    // No group: one colour, and nothing says the three clusters are the shifts.
    Dont: () => <NetworkChart {...HANDOFFS} data={SUPPORT_PEOPLE} links={SUPPORT_HANDOFFS} />,
  },

  size: {
    layout: "padded",
    Do: () => (
      <NetworkChart {...HANDOFFS} data={SUPPORT_PEOPLE} links={SUPPORT_HANDOFFS} group="shift" />
    ),
    // A hundred people: a crowd where few names fit.
    Dont: () => (
      <NetworkChart
        {...HANDOFFS}
        data={SUPPORT_CROWD}
        links={SUPPORT_CROWD_HANDOFFS}
        group="shift"
      />
    ),
  },
};
