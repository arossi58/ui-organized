import type { ComponentType } from "react";
import { GaugeChart as RGaugeChart } from "@ui-organized/react-charts";
import { GaugeChart as SGaugeChart } from "@ui-organized/svelte-charts";
import { GaugeChart as VGaugeChart } from "@ui-organized/vue-charts";
import { GOALS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const RINGS = {
  label: "Today's goals",
  data: GOALS,
  index: "goal",
  value: "done",
  max: "target",
  shape: "ring",
  locale: "en-US",
};
const ARC = {
  label: "Storage used",
  data: [{ name: "Storage", used: 72 }],
  index: "name",
  value: "used",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "GaugeChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RGaugeChart {...(p as any)} />,
  svelte: SGaugeChart as unknown as ComponentType<any>,
  vue: VGaugeChart as unknown as ComponentType<any>,
  cases: [
    { name: "rings", props: RINGS },
    { name: "one arc, no legend", props: ARC },
    { name: "a hidden ring", props: { ...RINGS, defaultHiddenSeries: ["Closed"] } },
    { name: "table view", props: { ...RINGS, defaultView: "table" } },
    {
      name: "labels, a fixed maximum and formats",
      props: {
        ...ARC,
        max: 80,
        indexLabel: "Disk",
        valueLabel: "Used",
        maxLabel: "Size",
        shareLabel: "Full",
        centerLabel: "Used",
        centerValue: "90%",
        valueFormat: { style: "unit", unit: "gigabyte" },
      },
    },
    { name: "empty", props: { ...RINGS, data: [] } },
    { name: "no keyboard", props: { ...RINGS, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...RINGS, tooltip: false } },
  ],
};

export default spec;
