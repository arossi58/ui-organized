import type { ComponentType } from "react";
import { ComposedChart as RComposedChart } from "@ui-organized/react-charts";
import { ComposedChart as SComposedChart } from "@ui-organized/svelte-charts";
import { ComposedChart as VComposedChart } from "@ui-organized/vue-charts";
import { COMPOSED_SERIES, MONTHS, REFERENCES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const COMPOSED = {
  label: "Revenue, costs and refunds",
  data: MONTHS,
  index: "month",
  series: COMPOSED_SERIES,
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "ComposedChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RComposedChart {...(p as any)} />,
  svelte: SComposedChart as unknown as ComponentType<any>,
  vue: VComposedChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: COMPOSED },
    { name: "one series, no legend", props: { ...COMPOSED, series: [COMPOSED_SERIES[0]] } },
    { name: "a hidden series", props: { ...COMPOSED, defaultHiddenSeries: ["refunds"] } },
    { name: "table view", props: { ...COMPOSED, defaultView: "table" } },
    {
      name: "index label and formats",
      props: {
        ...COMPOSED,
        indexLabel: "Month",
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
        secondaryValueFormat: { style: "percent", maximumFractionDigits: 0 },
      },
    },
    { name: "the right axis named otherwise", props: { ...COMPOSED, secondaryAxisLabel: "right" } },
    { name: "empty", props: { ...COMPOSED, data: [] } },
    { name: "no keyboard", props: { ...COMPOSED, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...COMPOSED, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    {
      name: "areas, stepped",
      props: {
        ...COMPOSED,
        series: COMPOSED_SERIES.map((s) => (s.type === "line" ? { ...s, type: "area" } : s)),
        curve: "step",
      },
    },
    { name: "references", props: { ...COMPOSED, references: REFERENCES } },
    { name: "fixed domain, no grid", props: { ...COMPOSED, yDomain: [0, 200], grid: false } },
  ],
};

export default spec;
