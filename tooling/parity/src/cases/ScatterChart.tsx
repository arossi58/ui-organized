import type { ComponentType } from "react";
import { ScatterChart as RScatterChart } from "@ui-organized/react-charts";
import { ScatterChart as SScatterChart } from "@ui-organized/svelte-charts";
import { ScatterChart as VScatterChart } from "@ui-organized/vue-charts";
import { CAMPAIGNS, DELIVERIES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const SCATTER = {
  label: "Spend and revenue",
  data: CAMPAIGNS,
  x: "spend",
  y: "revenue",
  locale: "en-US",
};

const HEXBIN = {
  label: "Delivery distance and time",
  data: DELIVERIES,
  x: "km",
  y: "minutes",
  variant: "hexbin",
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
    // A hexbin: a row per hexagon, and the scale legend in the groups' place.
    { name: "hexbin", props: HEXBIN },
    {
      name: "hexbin, labelled, coarser and formatted",
      props: {
        ...HEXBIN,
        xLabel: "Distance",
        yLabel: "Time",
        countLabel: "Deliveries",
        hexbinColumns: 8,
        xFormat: { style: "unit", unit: "kilometer" },
        valueFormat: { style: "unit", unit: "minute" },
      },
    },
    // A group and a size are left out: no group legend.
    { name: "hexbin, given a group", props: { ...HEXBIN, group: "minutes", size: "km" } },
    { name: "hexbin, fixed domains", props: { ...HEXBIN, xDomain: [0, 8], yDomain: [10, 50] } },
    { name: "hexbin, empty", props: { ...HEXBIN, data: [] } },
    { name: "hexbin, table view", props: { ...HEXBIN, defaultView: "table" } },
    // `size` is the bubbles' field; `textSize` is the frame's, and neither touches the other.
    { name: "bubbles, large text", props: { ...SCATTER, size: "orders", textSize: "lg" } },
  ],
};

export default spec;
