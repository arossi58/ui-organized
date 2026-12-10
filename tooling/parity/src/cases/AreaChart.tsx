import type { ComponentType } from "react";
import { AreaChart as RAreaChart } from "@ui-organized/react-charts";
import { AreaChart as SAreaChart } from "@ui-organized/svelte-charts";
import { AreaChart as VAreaChart } from "@ui-organized/vue-charts";
import { REFERENCES, SERIES, XY } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "AreaChart",
  // Every chart's plot is drawn after mount, so a server render is the frame
  // alone: caption, legend, view toggle, the empty plot box and the table.
  // That is the whole of what the three libraries render themselves; the plot
  // is charts-core's, and the browser scenarios compare it.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RAreaChart {...(p as any)} />,
  svelte: SAreaChart as unknown as ComponentType<any>,
  vue: VAreaChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: { ...XY } },
    { name: "one series, no legend", props: { ...XY, series: [SERIES[0]] } },
    { name: "a hidden series", props: { ...XY, defaultHiddenSeries: ["costs"] } },
    {
      name: "the last visible series is locked",
      props: { ...XY, defaultHiddenSeries: ["costs", "refunds"] },
    },
    { name: "table view", props: { ...XY, defaultView: "table" } },
    { name: "description", props: { ...XY, description: "2026, thousands of US dollars" } },
    { name: "caption hidden", props: { ...XY, captionVisible: false } },
    { name: "no legend, no toggle", props: { ...XY, legend: false, tableToggle: false } },
    { name: "index label", props: { ...XY, indexLabel: "Month" } },
    { name: "reloading", props: { ...XY, loading: true } },
    { name: "first load", props: { ...XY, data: [], loading: true } },
    { name: "empty", props: { ...XY, data: [] } },
    { name: "no keyboard", props: { ...XY, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...XY, tooltip: false } },
    { name: "keyboard hint", props: { ...XY, keyboardHint: "Pfeiltasten wählen einen Wert." } },
    { name: "references, as table footnotes", props: { ...XY, references: REFERENCES } },
    // Solid bands: keyed with a square.
    { name: "stacked", props: { ...XY, layout: "stacked" } },
    { name: "stream", props: { ...XY, layout: "stream" } },
  ],
};

export default spec;
