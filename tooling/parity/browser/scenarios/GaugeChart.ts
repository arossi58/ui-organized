import type { BrowserScenario } from "./scenario.js";
import { GOALS } from "../../src/fixtures/chartFixture.js";

/**
 * Gauge chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the rings animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const RINGS = {
  label: "Today's goals",
  data: GOALS,
  index: "goal",
  indexLabel: "Goal",
  value: "done",
  max: "target",
  shape: "ring",
  locale: "en-US",
};
const ARC = {
  label: "Storage used",
  data: [{ name: "Storage", used: 72 }],
  index: "name",
  value: "used",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__gauge-ring" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "GaugeChart",
    name: "rings, drawn",
    props: RINGS,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // One value on an arc, its value and name in the middle.
  {
    component: "GaugeChart",
    name: "an arc, drawn",
    props: ARC,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "GaugeChart",
    name: "a legend click hides a ring",
    props: RINGS,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="Closed"]' },
      { do: "wait", target: '.chart__legend-item[data-series="Closed"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // ring, and the readout only has to show wherever React's does.
  {
    component: "GaugeChart",
    name: "the keyboard steps to the innermost ring",
    props: RINGS,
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
