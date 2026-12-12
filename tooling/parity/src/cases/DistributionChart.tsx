import type { ComponentType } from "react";
import { DistributionChart as RDistributionChart } from "@ui-organized/react-charts";
import { DistributionChart as SDistributionChart } from "@ui-organized/svelte-charts";
import { DistributionChart as VDistributionChart } from "@ui-organized/vue-charts";
import { WAITS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const WAIT_TIMES = {
  label: "Ticket waits",
  data: WAITS,
  index: "day",
  value: "minutes",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "DistributionChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RDistributionChart {...(p as any)} />,
  svelte: SDistributionChart as unknown as ComponentType<any>,
  vue: VDistributionChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: WAIT_TIMES },
    { name: "table view", props: { ...WAIT_TIMES, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...WAIT_TIMES,
        indexLabel: "Day",
        valueLabel: "Minutes",
        summaryLabels: { count: "Tickets", outliers: "Long waits" },
        valueFormat: { style: "unit", unit: "minute" },
      },
    },
    {
      name: "a group without values",
      props: { ...WAIT_TIMES, data: [...WAITS, { day: "Thu", minutes: null }] },
    },
    { name: "a legend", props: { ...WAIT_TIMES, legend: true } },
    { name: "empty", props: { ...WAIT_TIMES, data: [] } },
    { name: "no keyboard", props: { ...WAIT_TIMES, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...WAIT_TIMES, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "violin", props: { ...WAIT_TIMES, variant: "violin" } },
    { name: "beeswarm", props: { ...WAIT_TIMES, variant: "beeswarm" } },
    // A ridgeline's plot grows with its groups, so the box is taller.
    {
      name: "ridgeline, taller than asked",
      props: { ...WAIT_TIMES, variant: "ridgeline", height: 60 },
    },
  ],
};

export default spec;
