import type { ComponentType } from "react";
import { HeatmapChart as RHeatmapChart } from "@ui-organized/react-charts";
import { HeatmapChart as SHeatmapChart } from "@ui-organized/svelte-charts";
import { HeatmapChart as VHeatmapChart } from "@ui-organized/vue-charts";
import { DAY_VISITS, REGION_CHANGE } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const HEATMAP = {
  label: "Visits by day",
  data: DAY_VISITS,
  x: "slot",
  y: "day",
  value: "visits",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "HeatmapChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, scale legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RHeatmapChart {...(p as any)} />,
  svelte: SHeatmapChart as unknown as ComponentType<any>,
  vue: VHeatmapChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: HEATMAP },
    { name: "table view", props: { ...HEATMAP, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...HEATMAP,
        yLabel: "Day",
        valueLabel: "Visits",
        valueFormat: { notation: "compact" },
        xFormat: (v: unknown) => `${v}`.toUpperCase(),
        yFormat: (v: unknown) => `${v}day`,
      },
    },
    {
      name: "diverging",
      props: {
        ...HEATMAP,
        data: REGION_CHANGE,
        x: "quarter",
        y: "region",
        value: "change",
        colorScale: "diverging",
        valueFormat: { style: "percent", signDisplay: "exceptZero" },
      },
    },
    { name: "no scale legend", props: { ...HEATMAP, legend: false } },
    { name: "no scale legend or toggle", props: { ...HEATMAP, legend: false, tableToggle: false } },
    { name: "empty", props: { ...HEATMAP, data: [] } },
    { name: "no keyboard", props: { ...HEATMAP, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...HEATMAP, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "value labels", props: { ...HEATMAP, valueLabels: true } },
    { name: "large text", props: { ...HEATMAP, textSize: "lg" } },
  ],
};

export default spec;
