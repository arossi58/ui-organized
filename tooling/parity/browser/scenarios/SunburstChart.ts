import type { BrowserScenario } from "./scenario.js";
import { BUDGET } from "../../src/fixtures/chartFixture.js";

/**
 * Sunburst chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const SUNBURST = {
  label: "Spend by team",
  data: BUDGET,
  index: "team",
  indexLabel: "Team",
  value: "spend",
  valueLabel: "Spend",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__sunburst-arc" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "SunburstChart",
    name: "drawn",
    props: SUNBURST,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A branch hidden from the start: the rest go once round the circle,
  // each in its own colour still.
  {
    component: "SunburstChart",
    name: "a hidden branch, drawn",
    props: { ...SUNBURST, defaultHiddenSeries: ["Sales"] },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // node, and the readout only has to show wherever React's does.
  {
    component: "SunburstChart",
    name: "the keyboard steps to a department",
    props: SUNBURST,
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
