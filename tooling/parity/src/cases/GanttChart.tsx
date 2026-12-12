import type { ComponentType } from "react";
import { GanttChart as RGanttChart } from "@ui-organized/react-charts";
import { GanttChart as SGanttChart } from "@ui-organized/svelte-charts";
import { GanttChart as VGanttChart } from "@ui-organized/vue-charts";
import { PLAN_REFERENCES, TASKS } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const GANTT = {
  label: "Release plan",
  data: TASKS,
  index: "task",
  start: "start",
  end: "end",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "GanttChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RGanttChart {...(p as any)} />,
  svelte: SGanttChart as unknown as ComponentType<any>,
  vue: VGanttChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: GANTT },
    { name: "grouped", props: { ...GANTT, group: "team" } },
    {
      name: "a hidden group",
      props: { ...GANTT, group: "team", defaultHiddenSeries: ["Design"] },
    },
    { name: "references", props: { ...GANTT, references: PLAN_REFERENCES } },
    {
      name: "labels",
      props: {
        ...GANTT,
        group: "team",
        indexLabel: "Task",
        groupLabel: "Team",
        startLabel: "From",
        endLabel: "To",
        durationLabel: "Takes",
      },
    },
    {
      name: "a date format",
      props: { ...GANTT, dateFormat: { month: "long", day: "numeric" } },
    },
    {
      name: "more tasks than the height holds",
      props: { ...GANTT, data: [...TASKS, ...TASKS, ...TASKS] },
    },
    { name: "table view", props: { ...GANTT, defaultView: "table" } },
    { name: "empty", props: { ...GANTT, data: [] } },
    { name: "no keyboard", props: { ...GANTT, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...GANTT, tooltip: false } },
  ],
};

export default spec;
