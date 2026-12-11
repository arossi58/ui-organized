import type { ComponentType } from "react";
import { FunnelChart as RFunnelChart } from "@ui-organized/react-charts";
import { FunnelChart as SFunnelChart } from "@ui-organized/svelte-charts";
import { FunnelChart as VFunnelChart } from "@ui-organized/vue-charts";
import { SIGNUPS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const FUNNEL = {
  label: "Sign-ups",
  data: SIGNUPS,
  index: "stage",
  value: "people",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "FunnelChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RFunnelChart {...(p as any)} />,
  svelte: SFunnelChart as unknown as ComponentType<any>,
  vue: VFunnelChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: FUNNEL },
    { name: "table view", props: { ...FUNNEL, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...FUNNEL,
        indexLabel: "Stage",
        valueLabel: "People",
        conversionLabel: "From before",
        overallLabel: "From visits",
        valueFormat: { notation: "compact" },
      },
    },
    {
      name: "a stage nobody reached",
      props: {
        ...FUNNEL,
        data: [
          { stage: "Visited", people: 100 },
          { stage: "Signed up", people: 0 },
          { stage: "Paid", people: null },
        ],
      },
    },
    { name: "a legend", props: { ...FUNNEL, legend: true } },
    { name: "empty", props: { ...FUNNEL, data: [] } },
    { name: "no keyboard", props: { ...FUNNEL, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...FUNNEL, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    {
      name: "vertical, no labels",
      props: { ...FUNNEL, orientation: "vertical", valueLabels: false, conversionLabels: false },
    },
  ],
};

export default spec;
