import { FunnelChart } from "@ui-organized/react-charts";
import { CHECKOUT, CHECKOUT_FIELDS, TRIAL_FUNNEL } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const TRIALS = {
  label: "Trials in November",
  description: "People at each stage",
  index: "stage",
  value: "people",
  valueLabel: "People",
  height: 220,
  locale: "en-US",
} as const;

const CHECKOUTS = {
  label: "Checkouts in November",
  description: "People at each stage",
  index: "stage",
  value: "people",
  valueLabel: "People",
  height: 220,
  locale: "en-US",
} as const;

export const funnelChartExamples: UsageExampleSet = {
  order: {
    layout: "padded",
    Do: () => <FunnelChart {...TRIALS} data={TRIAL_FUNNEL} />,
    // The docs are read with or without a trial, so more read them than started one: 208.5%.
    Dont: () => (
      <FunnelChart
        {...TRIALS}
        data={[
          TRIAL_FUNNEL[0]!,
          TRIAL_FUNNEL[1]!,
          { stage: "Read the docs", people: 6_900 },
          ...TRIAL_FUNNEL.slice(2),
        ]}
      />
    ),
  },

  orientation: {
    layout: "padded",
    Do: () => <FunnelChart {...TRIALS} data={TRIAL_FUNNEL} />,
    // Across a narrow column, the axis has room for only some of the names.
    Dont: () => <FunnelChart {...TRIALS} data={TRIAL_FUNNEL} orientation="vertical" />,
  },

  stages: {
    layout: "padded",
    Do: () => <FunnelChart {...CHECKOUTS} data={CHECKOUT} />,
    // Ten stages in the same height: thin bars, and no room between them for a share.
    Dont: () => <FunnelChart {...CHECKOUTS} data={CHECKOUT_FIELDS} />,
  },
};
