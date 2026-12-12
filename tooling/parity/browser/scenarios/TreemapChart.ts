import type { BrowserScenario } from "./scenario.js";
import { BUDGET } from "../../src/fixtures/chartFixture.js";

/**
 * Treemap chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const TREEMAP = {
  label: "Spend by team",
  data: BUDGET,
  index: "team",
  indexLabel: "Team",
  value: "spend",
  valueLabel: "Spend",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__treemap-tile" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "TreemapChart",
    name: "drawn",
    props: TREEMAP,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Each parent's strip above its tiles, with its name.
  {
    component: "TreemapChart",
    name: "nested, drawn",
    props: { ...TREEMAP, nested: true },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A branch hidden from the start: the rest laid out over the whole plot,
  // each in its own colour still.
  {
    component: "TreemapChart",
    name: "a hidden branch, drawn",
    props: { ...TREEMAP, defaultHiddenSeries: ["Sales"] },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // node, and the readout only has to show wherever React's does.
  {
    component: "TreemapChart",
    name: "the keyboard steps to a department",
    props: TREEMAP,
    steps: [
      DRAWN,
      { do: "focus", target: ".chart__focus" },
      { do: "press", key: "Home" },
      { do: "wait", target: ".chart__plot[data-active]" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout", ".chart__mark--active"],
  },
];

export default scenarios;
