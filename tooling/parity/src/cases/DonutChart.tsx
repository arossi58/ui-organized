import type { ComponentType } from "react";
import { DonutChart as RDonutChart } from "@ui-organized/react-charts";
import { DonutChart as SDonutChart } from "@ui-organized/svelte-charts";
import { DonutChart as VDonutChart } from "@ui-organized/vue-charts";
import { CHANNELS, COUNTRIES } from "../fixtures/chartFixture.js";

const DONUT = {
  label: "Visits by channel",
  data: CHANNELS,
  index: "channel",
  value: "visits",
  locale: "en-US",
};
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "DonutChart",
  // Every chart's plot is drawn after mount, so a server render is the frame
  // alone: caption, legend, view toggle, the empty plot box and the table.
  // That is the whole of what the three libraries render themselves; the plot
  // is charts-core's, and the browser scenarios compare it.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RDonutChart {...(p as any)} />,
  svelte: SDonutChart as unknown as ComponentType<any>,
  vue: VDonutChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: DONUT },
    { name: "centre text", props: { ...DONUT, centerValue: "100", centerLabel: "Visits" } },
    { name: "a hidden slice", props: { ...DONUT, defaultHiddenSeries: ["Direct"] } },
    {
      name: "more than eight slices fold into Other",
      props: { ...DONUT, data: COUNTRIES, index: "country" },
    },
    {
      name: "value and index labels",
      props: { ...DONUT, indexLabel: "Channel", valueLabel: "Visits" },
    },
    { name: "table view", props: { ...DONUT, defaultView: "table" } },
    { name: "empty", props: { ...DONUT, data: [] } },
    { name: "no keyboard", props: { ...DONUT, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...DONUT, tooltip: false } },
    { name: "keyboard hint", props: { ...DONUT, keyboardHint: "Pfeiltasten wählen einen Wert." } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "a pie", props: { ...DONUT, shape: "pie", centerValue: "100", centerLabel: "Visits" } },
    { name: "a half donut", props: { ...DONUT, angle: "half" } },
    { name: "large text", props: { ...DONUT, textSize: "lg" } },
  ],
};

export default spec;
