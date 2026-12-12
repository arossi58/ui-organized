import type { BrowserScenario } from "./scenario.js";
import { PLAN_REFERENCES, TASKS } from "../../src/fixtures/chartFixture.js";

/**
 * Gantt scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const GANTT = {
  label: "Release plan",
  data: TASKS,
  index: "task",
  start: "start",
  end: "end",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__gantt-bar" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "GanttChart",
    name: "drawn",
    props: GANTT,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Grouped, with a "Today" line and a freeze band across it.
  {
    component: "GanttChart",
    name: "grouped with references, drawn",
    props: { ...GANTT, group: "team", references: PLAN_REFERENCES },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "GanttChart",
    name: "a legend click hides a group",
    props: { ...GANTT, group: "team" },
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="Design"]' },
      { do: "wait", target: '.chart__legend-item[data-series="Design"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // task, and the readout only has to show wherever React's does.
  {
    component: "GanttChart",
    name: "the keyboard steps to the last task with a bar",
    props: GANTT,
    steps: [
      DRAWN,
      { do: "focus", target: ".chart__focus" },
      { do: "press", key: "End" },
      { do: "wait", target: ".chart__plot[data-active]" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout", ".chart__mark--active"],
  },
];

export default scenarios;
