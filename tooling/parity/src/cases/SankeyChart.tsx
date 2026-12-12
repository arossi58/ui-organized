import type { ComponentType } from "react";
import { SankeyChart as RSankeyChart } from "@ui-organized/react-charts";
import { SankeyChart as SSankeyChart } from "@ui-organized/svelte-charts";
import { SankeyChart as VSankeyChart } from "@ui-organized/vue-charts";
import { VISIT_FLOWS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const SANKEY = {
  label: "Visits",
  data: VISIT_FLOWS,
  source: "from",
  target: "to",
  value: "visits",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "SankeyChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RSankeyChart {...(p as any)} />,
  svelte: SSankeyChart as unknown as ComponentType<any>,
  vue: VSankeyChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: SANKEY },
    { name: "table view", props: { ...SANKEY, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...SANKEY,
        sourceLabel: "From",
        targetLabel: "To",
        valueLabel: "Visits",
        inLabel: "Arrived",
        outLabel: "Left",
        valueFormat: { notation: "compact" },
      },
    },
    {
      name: "flows left out",
      props: {
        ...SANKEY,
        data: [
          { from: "Search", to: "Home", visits: 100 },
          { from: "Home", to: "Home", visits: 5 },
          { from: "Home", to: "Left", visits: 0 },
          { from: "Home", to: "Search", visits: 20 },
          { from: "Home", to: "Signed up", visits: 40 },
        ],
      },
    },
    { name: "a legend of its nodes", props: { ...SANKEY, legend: true } },
    { name: "empty", props: { ...SANKEY, data: [] } },
    { name: "no keyboard", props: { ...SANKEY, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...SANKEY, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "a node order", props: { ...SANKEY, nodeOrder: ["Social", "Search"] } },
    { name: "large text", props: { ...SANKEY, textSize: "lg" } },
  ],
};

export default spec;
