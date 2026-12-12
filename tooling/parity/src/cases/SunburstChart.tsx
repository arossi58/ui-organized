import type { ComponentType } from "react";
import { SunburstChart as RSunburstChart } from "@ui-organized/react-charts";
import { SunburstChart as SSunburstChart } from "@ui-organized/svelte-charts";
import { SunburstChart as VSunburstChart } from "@ui-organized/vue-charts";
import { BUDGET } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const SUNBURST = {
  label: "Spend by team",
  data: BUDGET,
  index: "team",
  value: "spend",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "SunburstChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RSunburstChart {...(p as any)} />,
  svelte: SSunburstChart as unknown as ComponentType<any>,
  vue: VSunburstChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: SUNBURST },
    { name: "a hidden branch", props: { ...SUNBURST, defaultHiddenSeries: ["Sales"] } },
    {
      name: "a lone root is the whole",
      props: {
        ...SUNBURST,
        data: [{ team: "Company" }, ...BUDGET.map((row) => ({ parent: "Company", ...row }))],
      },
    },
    {
      name: "labels and formats",
      props: {
        ...SUNBURST,
        indexLabel: "Team",
        parentLabel: "Department",
        valueLabel: "Spend",
        parentShareLabel: "Of department",
        totalShareLabel: "Of budget",
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
      },
    },
    {
      name: "another parent field",
      props: {
        ...SUNBURST,
        parent: "within",
        data: BUDGET.map(({ parent, ...row }) => ({ ...row, within: parent })),
      },
    },
    { name: "table view", props: { ...SUNBURST, defaultView: "table" } },
    { name: "empty", props: { ...SUNBURST, data: [] } },
    { name: "no keyboard", props: { ...SUNBURST, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...SUNBURST, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "no labels", props: { ...SUNBURST, labels: false } },
  ],
};

export default spec;
