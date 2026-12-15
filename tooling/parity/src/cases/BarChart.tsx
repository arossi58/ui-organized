import type { ComponentType } from "react";
import { BarChart as RBarChart } from "@ui-organized/react-charts";
import { BarChart as SBarChart } from "@ui-organized/svelte-charts";
import { BarChart as VBarChart } from "@ui-organized/vue-charts";
import { REFERENCES, SERIES, XY } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "BarChart",
  // Every chart's plot is drawn after mount, so a server render is the frame
  // alone: caption, legend, view toggle, the empty plot box and the table.
  // That is the whole of what the three libraries render themselves; the plot
  // is charts-core's, and the browser scenarios compare it.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RBarChart {...(p as any)} />,
  svelte: SBarChart as unknown as ComponentType<any>,
  vue: VBarChart as unknown as ComponentType<any>,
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
    { name: "stacked", props: { ...XY, layout: "stacked" } },
    { name: "expanded", props: { ...XY, layout: "expanded" } },
    // Its legend keys come from the diverging scale, not the series' slots.
    { name: "diverging", props: { ...XY, layout: "diverging" } },
    { name: "horizontal", props: { ...XY, orientation: "horizontal" } },
    { name: "value labels", props: { ...XY, valueLabels: true } },
    // A class on the figure; the plot reads its sizes from the tokens it sets.
    { name: "small text", props: { ...XY, textSize: "sm" } },
    { name: "large text", props: { ...XY, textSize: "lg" } },
    {
      name: "a zoom range",
      props: { ...XY, zoom: true, defaultZoomRange: { from: "Feb", to: "Mar" } },
    },
    // Horizontal bars take no zoom: no strip, no Reset zoom.
    {
      name: "zoom on horizontal bars is ignored",
      props: {
        ...XY,
        orientation: "horizontal",
        zoom: true,
        defaultZoomRange: { from: "Feb", to: "Mar" },
      },
    },
  ],
};

export default spec;
