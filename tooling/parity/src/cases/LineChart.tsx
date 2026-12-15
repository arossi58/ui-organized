import type { ComponentType } from "react";
import { LineChart as RLineChart } from "@ui-organized/react-charts";
import { LineChart as SLineChart } from "@ui-organized/svelte-charts";
import { LineChart as VLineChart } from "@ui-organized/vue-charts";
import { BANDED, BANDS, REFERENCES, SERIES, XY } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "LineChart",
  // Every chart's plot is drawn after mount, so a server render is the frame
  // alone: caption, legend, view toggle, the empty plot box and the table.
  // That is the whole of what the three libraries render themselves; the plot
  // is charts-core's, and the browser scenarios compare it.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RLineChart {...(p as any)} />,
  svelte: SLineChart as unknown as ComponentType<any>,
  vue: VLineChart as unknown as ComponentType<any>,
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
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "points and end labels", props: { ...XY, points: true, endLabels: true } },
    { name: "a reversed value axis", props: { ...XY, yReverse: true } },
    // The table keeps to the window: the last two months.
    { name: "a window", props: { ...XY, window: 2 } },
    // A column after revenue's, "–" where January has no range.
    { name: "a band, as a table column", props: { ...XY, data: BANDED, bands: BANDS } },
    { name: "large text", props: { ...XY, textSize: "lg" } },
    // Zoom grows the figure by the strip, names the zoom keys in the hint, and
    // keeps every row in the table; a range adds Reset zoom to the controls.
    { name: "zoom on", props: { ...XY, zoom: true } },
    { name: "a zoom range", props: { ...XY, zoom: true, zoomRange: { from: "Feb", to: "Mar" } } },
    {
      name: "a zoom range in a window",
      props: {
        ...XY,
        zoom: true,
        window: 2,
        defaultZoomRange: { from: "Jan", to: "Feb" },
        zoomResetLabel: "Alles zeigen",
      },
    },
  ],
};

export default spec;
