import type { ComponentType } from "react";
import { RadialChart as RRadialChart } from "@ui-organized/react-charts";
import { RadialChart as SRadialChart } from "@ui-organized/svelte-charts";
import { RadialChart as VRadialChart } from "@ui-organized/vue-charts";
import { DAY_ORDER_SERIES, DAY_ORDERS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const RADIAL = {
  label: "Orders through the day",
  data: DAY_ORDERS,
  index: "part",
  series: DAY_ORDER_SERIES,
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "RadialChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RRadialChart {...(p as any)} />,
  svelte: SRadialChart as unknown as ComponentType<any>,
  vue: VRadialChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: RADIAL },
    { name: "one series, no legend", props: { ...RADIAL, series: [DAY_ORDER_SERIES[0]] } },
    { name: "a hidden series", props: { ...RADIAL, defaultHiddenSeries: ["app"] } },
    { name: "table view", props: { ...RADIAL, defaultView: "table" } },
    {
      name: "index label, max and formats",
      props: {
        ...RADIAL,
        indexLabel: "Part of the day",
        max: 100,
        valueFormat: { minimumFractionDigits: 1 },
      },
    },
    { name: "lines", props: { ...RADIAL, variant: "line" } },
    { name: "areas", props: { ...RADIAL, variant: "area" } },
    { name: "empty", props: { ...RADIAL, data: [] } },
    { name: "no keyboard", props: { ...RADIAL, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...RADIAL, tooltip: false } },
  ],
};

export default spec;
