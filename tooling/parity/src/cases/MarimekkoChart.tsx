import type { ComponentType } from "react";
import { MarimekkoChart as RMarimekkoChart } from "@ui-organized/react-charts";
import { MarimekkoChart as SMarimekkoChart } from "@ui-organized/svelte-charts";
import { MarimekkoChart as VMarimekkoChart } from "@ui-organized/vue-charts";
import { CHANNEL_LINES, LINE_SERIES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const MARIMEKKO = {
  label: "Revenue by channel",
  data: CHANNEL_LINES,
  index: "channel",
  series: LINE_SERIES,
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "MarimekkoChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RMarimekkoChart {...(p as any)} />,
  svelte: SMarimekkoChart as unknown as ComponentType<any>,
  vue: VMarimekkoChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: MARIMEKKO },
    { name: "a hidden series", props: { ...MARIMEKKO, defaultHiddenSeries: ["gardens"] } },
    { name: "one series, no legend", props: { ...MARIMEKKO, series: [LINE_SERIES[0]] } },
    {
      name: "labels and formats",
      props: {
        ...MARIMEKKO,
        indexLabel: "Channel",
        seriesLabel: "Line",
        valueLabel: "Revenue",
        columnShareLabel: "Of channel",
        totalShareLabel: "Of revenue",
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
      },
    },
    { name: "table view", props: { ...MARIMEKKO, defaultView: "table" } },
    { name: "empty", props: { ...MARIMEKKO, data: [] } },
    { name: "no keyboard", props: { ...MARIMEKKO, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...MARIMEKKO, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "no labels, no grid", props: { ...MARIMEKKO, labels: false, grid: false } },
  ],
};

export default spec;
