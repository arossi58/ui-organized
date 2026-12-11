import type { ComponentType } from "react";
import { WaterfallChart as RWaterfallChart } from "@ui-organized/react-charts";
import { WaterfallChart as SWaterfallChart } from "@ui-organized/svelte-charts";
import { WaterfallChart as VWaterfallChart } from "@ui-organized/vue-charts";
import { CASH, STATEMENT } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const WATERFALL = {
  label: "Operating profit",
  data: STATEMENT,
  index: "line",
  value: "amount",
  total: "subtotal",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "WaterfallChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RWaterfallChart {...(p as any)} />,
  svelte: SWaterfallChart as unknown as ComponentType<any>,
  vue: VWaterfallChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: WATERFALL },
    { name: "no totals", props: { ...WATERFALL, total: undefined } },
    { name: "totals hidden", props: { ...WATERFALL, defaultHiddenSeries: ["total"] } },
    { name: "table view", props: { ...WATERFALL, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...WATERFALL,
        indexLabel: "Line",
        valueLabel: "Amount",
        increaseLabel: "Gain",
        decreaseLabel: "Loss",
        totalLabel: "Balance",
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
      },
    },
    {
      name: "an opening balance, closing below 0",
      props: { ...WATERFALL, data: CASH, index: "item", total: "balance" },
    },
    { name: "empty", props: { ...WATERFALL, data: [] } },
    { name: "no legend", props: { ...WATERFALL, legend: false } },
    { name: "no keyboard", props: { ...WATERFALL, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...WATERFALL, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    {
      name: "horizontal, no value labels",
      props: { ...WATERFALL, orientation: "horizontal", valueLabels: false },
    },
    {
      name: "references",
      props: {
        ...WATERFALL,
        references: [
          { label: "Target", value: 300 },
          { label: "Usual range", from: 200, to: 260 },
        ],
      },
    },
    { name: "fixed domain, no grid", props: { ...WATERFALL, yDomain: [0, 800], grid: false } },
  ],
};

export default spec;
