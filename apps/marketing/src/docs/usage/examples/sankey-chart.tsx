import { SankeyChart } from "@ui-organized/react-charts";
import { CAMPAIGN_FLOWS, CHANNEL_FLOWS, PRICING_FLOWS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const VISITS = {
  label: "Pricing page visits in November",
  description: "Where they came from, and where they went",
  source: "from",
  target: "to",
  value: "visits",
  sourceLabel: "From",
  targetLabel: "To",
  valueLabel: "Visits",
  height: 220,
  locale: "en-US",
} as const;

export const sankeyChartExamples: UsageExampleSet = {
  balance: {
    layout: "padded",
    Do: () => <SankeyChart {...VISITS} data={PRICING_FLOWS} />,
    // The 400 who left have no flow: Pricing's bar holds 900, its one flow out 500.
    Dont: () => <SankeyChart {...VISITS} data={PRICING_FLOWS.filter((f) => f.to !== "Left")} />,
  },

  nodes: {
    layout: "padded",
    Do: () => (
      <SankeyChart
        {...VISITS}
        label="Trials by channel in November"
        description="Visits by channel, and whether they started a trial"
        data={CHANNEL_FLOWS}
      />
    ),
    // Fourteen campaigns in one column: too little room for every name.
    Dont: () => (
      <SankeyChart
        {...VISITS}
        label="Trials by campaign in November"
        description="Visits by campaign, and whether they started a trial"
        data={CAMPAIGN_FLOWS}
      />
    ),
  },
};
