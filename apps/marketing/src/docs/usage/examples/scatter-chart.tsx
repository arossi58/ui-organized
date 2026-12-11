import { ScatterChart } from "@ui-organized/react-charts";
import { CAMPAIGNS, WEEKS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const USD = { style: "currency", currency: "USD", notation: "compact" } as const;

const CAMPAIGN_AXES = {
  data: CAMPAIGNS,
  x: "spend",
  y: "revenue",
  index: "campaign",
  xLabel: "Ad spend",
  yLabel: "Revenue",
  xFormat: USD,
  valueFormat: USD,
  height: 200,
  locale: "en-US",
} as const;

export const scatterChartExamples: UsageExampleSet = {
  relation: {
    layout: "padded",
    Do: () => <ScatterChart label="Spend and revenue by campaign" {...CAMPAIGN_AXES} />,
    // One measure against the week: loose dots where a line would show the trend.
    Dont: () => (
      <ScatterChart
        label="Visits by week"
        data={WEEKS}
        x="week"
        y="visits"
        xLabel="Week"
        yLabel="Visits"
        height={200}
        locale="en-US"
      />
    ),
  },

  groups: {
    layout: "padded",
    Do: () => (
      <ScatterChart
        label="Spend and revenue by campaign"
        {...CAMPAIGN_AXES}
        group="channel"
        groupLabel="Channel"
      />
    ),
    // A group per campaign: nine colours, nine legend entries, and no grouping at all.
    Dont: () => (
      <ScatterChart
        label="Spend and revenue by campaign"
        {...CAMPAIGN_AXES}
        group="campaign"
        groupLabel="Campaign"
      />
    ),
  },

  bubble: {
    layout: "padded",
    Do: () => (
      <ScatterChart
        label="Spend, revenue and orders by campaign"
        description="Each bubble's size is its orders."
        {...CAMPAIGN_AXES}
        size="orders"
        sizeLabel="Orders"
      />
    ),
    // Sized by revenue, which the height already shows.
    Dont: () => (
      <ScatterChart
        label="Spend and revenue by campaign"
        {...CAMPAIGN_AXES}
        size="revenue"
        sizeLabel="Revenue"
      />
    ),
  },
};
