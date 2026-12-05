import { Metrics } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

export const metricsExamples: UsageExampleSet = {
  count: {
    layout: "fullscreen",
    Do: () => (
      <Metrics
        padding="sm"
        headingLevel={3}
        title="By the numbers"
        items={[
          { label: "Teams", value: "12,400" },
          { label: "Uptime", value: "99.98%" },
        ]}
      />
    ),
    // Eight numbers: none of them stands out, and the row reads as a table.
    Dont: () => (
      <Metrics
        padding="sm"
        headingLevel={3}
        title="By the numbers"
        columns={4}
        items={[
          { label: "Teams", value: "12,400" },
          { label: "Uptime", value: "99.98%" },
          { label: "Countries", value: "140" },
          { label: "Reply", value: "4 min" },
          { label: "Seats", value: "86k" },
          { label: "Exports", value: "2.1M" },
          { label: "Alerts", value: "310k" },
          { label: "Rating", value: "4.8" },
        ]}
      />
    ),
  },

  context: {
    layout: "fullscreen",
    Do: () => (
      <Metrics
        padding="sm"
        headingLevel={3}
        title="This year"
        items={[
          {
            label: "Teams",
            value: "12,400",
            delta: "+18%",
            trend: "up",
            description: "since last year",
          },
        ]}
      />
    ),
    // A delta with nothing beside it: up 18% on what?
    Dont: () => (
      <Metrics
        padding="sm"
        headingLevel={3}
        title="This year"
        items={[{ label: "Teams", value: "12,400", delta: "+18%", trend: "up" }]}
      />
    ),
  },
};
