import type { ComponentType } from "react";
import { TreeChart as RTreeChart } from "@ui-organized/react-charts";
import { TreeChart as STreeChart } from "@ui-organized/svelte-charts";
import { TreeChart as VTreeChart } from "@ui-organized/vue-charts";
import { TEAM_TREE } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const TREE = {
  label: "Teams",
  data: TEAM_TREE,
  index: "team",
  value: "people",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "TreeChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RTreeChart {...(p as any)} />,
  svelte: STreeChart as unknown as ComponentType<any>,
  vue: VTreeChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: TREE },
    { name: "table view", props: { ...TREE, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...TREE,
        indexLabel: "Team",
        parentLabel: "Reports to",
        levelLabel: "Depth",
        valueLabel: "People",
        valueFormat: { notation: "compact" },
      },
    },
    { name: "no value", props: { ...TREE, value: undefined } },
    {
      name: "rows left out",
      props: {
        ...TREE,
        data: [
          { team: "Studio" },
          { team: "Web", parent: "Studio", people: 5 },
          { team: "Web", parent: "Studio", people: 2 },
          { team: "Native", parent: "Mobile", people: 3 },
          { people: 1 },
        ],
      },
    },
    {
      name: "another parent field",
      props: {
        ...TREE,
        data: [{ team: "Studio" }, { team: "Web", lead: "Studio" }],
        parent: "lead",
      },
    },
    { name: "a legend", props: { ...TREE, legend: true } },
    { name: "an org chart's legend", props: { ...TREE, legend: true, orientation: "vertical" } },
    { name: "empty", props: { ...TREE, data: [] } },
    { name: "no keyboard", props: { ...TREE, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...TREE, tooltip: false } },
  ],
};

export default spec;
