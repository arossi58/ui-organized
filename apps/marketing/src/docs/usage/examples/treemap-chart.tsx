import { TreemapChart } from "@ui-organized/react-charts";
import { MARKET_REVENUE, SQUAD_SPEND, TEAM_SPEND } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const USD = { style: "currency", currency: "USD", notation: "compact" } as const;

const SPEND = {
  label: "Spend by team",
  description: "This year",
  index: "team",
  value: "spend",
  valueLabel: "Spend",
  valueFormat: USD,
  height: 240,
  locale: "en-US",
} as const;

const REVENUE = {
  label: "Revenue by market",
  description: "This year",
  data: MARKET_REVENUE,
  index: "market",
  value: "revenue",
  valueLabel: "Revenue",
  valueFormat: USD,
  height: 260,
  locale: "en-US",
} as const;

export const treemapChartExamples: UsageExampleSet = {
  branches: {
    layout: "padded",
    Do: () => <TreemapChart {...SPEND} data={TEAM_SPEND} />,
    // The same teams with no departments: nine colours, and nothing to group them by.
    Dont: () => (
      <TreemapChart
        {...SPEND}
        data={TEAM_SPEND.filter((row) => row.parent).map(({ team, spend }) => ({ team, spend }))}
      />
    ),
  },

  nested: {
    layout: "padded",
    Do: () => <TreemapChart {...REVENUE} nested />,
    // New York and Chicago sit beside Canada in one colour, with nothing to say they are one country.
    Dont: () => <TreemapChart {...REVENUE} />,
  },

  parts: {
    layout: "padded",
    Do: () => <TreemapChart {...SPEND} data={TEAM_SPEND} />,
    // Forty squads in the same space: most tiles too small for a name.
    Dont: () => <TreemapChart {...SPEND} data={SQUAD_SPEND} />,
  },
};
