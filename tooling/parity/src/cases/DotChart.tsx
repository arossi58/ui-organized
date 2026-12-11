import type { ComponentType } from "react";
import { DotChart as RDotChart } from "@ui-organized/react-charts";
import { DotChart as SDotChart } from "@ui-organized/svelte-charts";
import { DotChart as VDotChart } from "@ui-organized/vue-charts";
import { STORE_SERIES, STORES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const DOT = {
  label: "Scores by store",
  data: STORES,
  index: "store",
  series: STORE_SERIES,
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "DotChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RDotChart {...(p as any)} />,
  svelte: SDotChart as unknown as ComponentType<any>,
  vue: VDotChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: DOT },
    { name: "one series, no legend", props: { ...DOT, series: [STORE_SERIES[0]] } },
    { name: "a hidden series", props: { ...DOT, defaultHiddenSeries: ["now"] } },
    { name: "table view", props: { ...DOT, defaultView: "table" } },
    {
      name: "index label and formats",
      props: {
        ...DOT,
        indexLabel: "Store",
        valueFormat: { style: "percent", maximumFractionDigits: 0 },
      },
    },
    { name: "empty", props: { ...DOT, data: [] } },
    { name: "no keyboard", props: { ...DOT, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...DOT, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "lollipop", props: { ...DOT, variant: "lollipop" } },
    { name: "dumbbell, vertical", props: { ...DOT, variant: "dumbbell", orientation: "vertical" } },
    {
      name: "references",
      props: {
        ...DOT,
        references: [
          { label: "Goal", value: 50 },
          { label: "Usual range", from: 40, to: 55 },
        ],
      },
    },
    { name: "fixed domain, no grid", props: { ...DOT, yDomain: [30, 60], grid: false } },
  ],
};

export default spec;
