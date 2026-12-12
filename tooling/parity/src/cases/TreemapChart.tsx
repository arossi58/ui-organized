import type { ComponentType } from "react";
import { TreemapChart as RTreemapChart } from "@ui-organized/react-charts";
import { TreemapChart as STreemapChart } from "@ui-organized/svelte-charts";
import { TreemapChart as VTreemapChart } from "@ui-organized/vue-charts";
import { BUDGET } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const TREEMAP = {
  label: "Spend by team",
  data: BUDGET,
  index: "team",
  value: "spend",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "TreemapChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RTreemapChart {...(p as any)} />,
  svelte: STreemapChart as unknown as ComponentType<any>,
  vue: VTreemapChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: TREEMAP },
    { name: "a hidden branch", props: { ...TREEMAP, defaultHiddenSeries: ["Sales"] } },
    {
      name: "a lone root is the whole",
      props: {
        ...TREEMAP,
        data: [{ team: "Company" }, ...BUDGET.map((row) => ({ parent: "Company", ...row }))],
      },
    },
    {
      name: "labels and formats",
      props: {
        ...TREEMAP,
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
        ...TREEMAP,
        parent: "within",
        data: BUDGET.map(({ parent, ...row }) => ({ ...row, within: parent })),
      },
    },
    { name: "table view", props: { ...TREEMAP, defaultView: "table" } },
    { name: "empty", props: { ...TREEMAP, data: [] } },
    { name: "no keyboard", props: { ...TREEMAP, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...TREEMAP, tooltip: false } },
    // Drawn in the plot, so the server render is the same frame and table.
    { name: "nested, no labels", props: { ...TREEMAP, nested: true, labels: false } },
  ],
};

export default spec;
