import type { ComponentType } from "react";
import { WaffleChart as RWaffleChart } from "@ui-organized/react-charts";
import { WaffleChart as SWaffleChart } from "@ui-organized/svelte-charts";
import { WaffleChart as VWaffleChart } from "@ui-organized/vue-charts";
import { CHANNELS, COUNTRIES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const WAFFLE = {
  label: "Visits by channel",
  data: CHANNELS,
  index: "channel",
  value: "visits",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "WaffleChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RWaffleChart {...(p as any)} />,
  svelte: SWaffleChart as unknown as ComponentType<any>,
  vue: VWaffleChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: WAFFLE },
    { name: "a hidden part", props: { ...WAFFLE, defaultHiddenSeries: ["Direct"] } },
    {
      name: "more than eight parts fold into Other",
      props: { ...WAFFLE, data: COUNTRIES, index: "country" },
    },
    {
      name: "one share of a total",
      props: { ...WAFFLE, data: CHANNELS.slice(0, 1), total: 200 },
    },
    {
      name: "labels",
      props: { ...WAFFLE, indexLabel: "Channel", valueLabel: "Visits", shareLabel: "Of all" },
    },
    { name: "table view", props: { ...WAFFLE, defaultView: "table" } },
    { name: "empty", props: { ...WAFFLE, data: [] } },
    { name: "no keyboard", props: { ...WAFFLE, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...WAFFLE, tooltip: false } },
  ],
};

export default spec;
