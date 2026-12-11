import type { ComponentType } from "react";
import { ScatterChart as RScatterChart } from "@ui-organized/react-charts";
import { ScatterChart as SScatterChart } from "@ui-organized/svelte-charts";
import { ScatterChart as VScatterChart } from "@ui-organized/vue-charts";
import { CAMPAIGNS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const SCATTER = {
  label: "Spend and revenue",
  data: CAMPAIGNS,
  x: "spend",
  y: "revenue",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "ScatterChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RScatterChart {...(p as any)} />,
  svelte: SScatterChart as unknown as ComponentType<any>,
  vue: VScatterChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: SCATTER },
    {
      name: "named, grouped and sized",
      props: {
        ...SCATTER,
        index: "campaign",
        indexLabel: "Campaign",
        group: "channel",
        groupLabel: "Channel",
        size: "orders",
        sizeLabel: "Orders",
        xLabel: "Ad spend",
        yLabel: "Revenue",
      },
    },
    {
      name: "a hidden group",
      props: { ...SCATTER, group: "channel", defaultHiddenSeries: ["Social"] },
    },
    {
      name: "formats",
      props: {
        ...SCATTER,
        index: "campaign",
        xFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
        size: "orders",
        sizeFormat: { maximumFractionDigits: 1 },
      },
    },
    { name: "a legend for one group", props: { ...SCATTER, legend: true, yLabel: "Revenue" } },
    { name: "table view", props: { ...SCATTER, defaultView: "table" } },
    { name: "empty", props: { ...SCATTER, data: [] } },
    { name: "no keyboard", props: { ...SCATTER, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...SCATTER, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    {
      name: "fixed domains",
      props: { ...SCATTER, xDomain: [0, 3000], yDomain: [0, undefined], grid: false },
    },
  ],
};

export default spec;
