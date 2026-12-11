import type { BrowserScenario } from "./scenario.js";
import { STORE_SERIES, STORES } from "../../src/fixtures/chartFixture.js";

/**
 * Dot chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction Unovis animates the change, so
 * those scenarios compare the frame and leave the plot out.
 */

const DOT = {
  label: "Scores by store",
  data: STORES,
  index: "store",
  indexLabel: "Store",
  series: STORE_SERIES,
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__dot" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "DotChart",
    name: "drawn",
    props: DOT,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Stems from zero, two to a row, side by side.
  {
    component: "DotChart",
    name: "lollipops, drawn",
    props: { ...DOT, variant: "lollipop" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Rows across, each row's dots joined from its least value to its most.
  {
    component: "DotChart",
    name: "dumbbells upright, drawn",
    props: { ...DOT, variant: "dumbbell", orientation: "vertical" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "DotChart",
    name: "a legend click hides a series",
    props: DOT,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="now"]' },
      { do: "wait", target: '.chart__legend-item[data-series="now"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "DotChart",
    name: "the keyboard steps to the first row",
    props: DOT,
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
