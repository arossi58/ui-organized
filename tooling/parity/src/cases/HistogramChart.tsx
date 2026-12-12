import type { ComponentType } from "react";
import { HistogramChart as RHistogramChart } from "@ui-organized/react-charts";
import { HistogramChart as SHistogramChart } from "@ui-organized/svelte-charts";
import { HistogramChart as VHistogramChart } from "@ui-organized/vue-charts";
import { ORDER_VALUES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const HISTOGRAM = {
  label: "Order values",
  data: ORDER_VALUES,
  value: "value",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "HistogramChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RHistogramChart {...(p as any)} />,
  svelte: SHistogramChart as unknown as ComponentType<any>,
  vue: VHistogramChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: HISTOGRAM },
    {
      name: "grouped, with labels and formats",
      props: {
        ...HISTOGRAM,
        group: "channel",
        valueLabel: "Order value",
        measureLabel: "Orders",
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
      },
    },
    {
      name: "a hidden group",
      props: { ...HISTOGRAM, group: "channel", defaultHiddenSeries: ["Web"] },
    },
    { name: "about five bins", props: { ...HISTOGRAM, bins: 5 } },
    { name: "bins 25 wide", props: { ...HISTOGRAM, bins: { width: 25 } } },
    {
      name: "density",
      props: { ...HISTOGRAM, group: "channel", variant: "density", bins: { width: 20 } },
    },
    { name: "density, a set bandwidth", props: { ...HISTOGRAM, variant: "density", bandwidth: 8 } },
    { name: "ecdf", props: { ...HISTOGRAM, group: "channel", variant: "ecdf" } },
    { name: "a legend for one group", props: { ...HISTOGRAM, legend: true } },
    { name: "table view", props: { ...HISTOGRAM, defaultView: "table" } },
    { name: "empty", props: { ...HISTOGRAM, data: [] } },
    { name: "no keyboard", props: { ...HISTOGRAM, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...HISTOGRAM, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "no grid", props: { ...HISTOGRAM, grid: false } },
  ],
};

export default spec;
