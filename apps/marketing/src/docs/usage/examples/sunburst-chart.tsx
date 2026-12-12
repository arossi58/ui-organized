import { SunburstChart } from "@ui-organized/react-charts";
import { MARKET_REVENUE, SQUAD_SPEND, STORE_REVENUE, TEAM_SPEND } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const USD = { style: "currency", currency: "USD", notation: "compact" } as const;

const SPEND = {
  label: "Spend by team",
  description: "This year",
  index: "team",
  value: "spend",
  valueLabel: "Spend",
  valueFormat: USD,
  height: 260,
  locale: "en-US",
} as const;

const REVENUE = {
  label: "Revenue by market",
  description: "This year",
  index: "market",
  value: "revenue",
  valueLabel: "Revenue",
  valueFormat: USD,
  height: 260,
  locale: "en-US",
} as const;

export const sunburstChartExamples: UsageExampleSet = {
  branches: {
    layout: "padded",
    Do: () => <SunburstChart {...SPEND} data={TEAM_SPEND} />,
    // The same teams with no departments: one ring of nine colours, a donut.
    Dont: () => (
      <SunburstChart
        {...SPEND}
        data={TEAM_SPEND.filter((row) => row.parent).map(({ team, spend }) => ({ team, spend }))}
      />
    ),
  },

  levels: {
    layout: "padded",
    Do: () => <SunburstChart {...REVENUE} data={MARKET_REVENUE} />,
    // Down to every store: five rings, each too thin for a name.
    Dont: () => <SunburstChart {...REVENUE} data={STORE_REVENUE} />,
  },

  parts: {
    layout: "padded",
    Do: () => <SunburstChart {...SPEND} data={TEAM_SPEND} />,
    // Forty squads round the outer ring: most arcs too narrow for a name.
    Dont: () => <SunburstChart {...SPEND} data={SQUAD_SPEND} />,
  },
};
