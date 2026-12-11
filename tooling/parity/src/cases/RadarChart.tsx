import type { ComponentType } from "react";
import { RadarChart as RRadarChart } from "@ui-organized/react-charts";
import { RadarChart as SRadarChart } from "@ui-organized/svelte-charts";
import { RadarChart as VRadarChart } from "@ui-organized/vue-charts";
import { SCORE_SERIES, SCORES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const RADAR = {
  label: "Scores by release",
  data: SCORES,
  index: "measure",
  series: SCORE_SERIES,
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "RadarChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RRadarChart {...(p as any)} />,
  svelte: SRadarChart as unknown as ComponentType<any>,
  vue: VRadarChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: RADAR },
    { name: "one series, no legend", props: { ...RADAR, series: [SCORE_SERIES[0]] } },
    { name: "a hidden series", props: { ...RADAR, defaultHiddenSeries: ["v2"] } },
    { name: "table view", props: { ...RADAR, defaultView: "table" } },
    {
      name: "index label, max and formats",
      props: {
        ...RADAR,
        indexLabel: "Measure",
        max: 5,
        valueFormat: { minimumFractionDigits: 1 },
      },
    },
    { name: "empty", props: { ...RADAR, data: [] } },
    { name: "no keyboard", props: { ...RADAR, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...RADAR, tooltip: false } },
  ],
};

export default spec;
