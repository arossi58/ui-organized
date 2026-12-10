import type { BrowserScenario } from "./scenario.js";
import { MONTHS, REFERENCES, SERIES } from "../../src/fixtures/chartFixture.js";

/**
 * Line chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, so nothing is caught mid-way. After an interaction Unovis
 * animates the change, and the harness does not emulate reduced motion, so
 * those scenarios compare the frame (legend, toggle, table) and leave the
 * plot out.
 */

const XY = {
  label: "Revenue by month",
  data: MONTHS,
  index: "month",
  series: SERIES,
  locale: "en-US",
};
const DRAWN = { do: "wait", target: '.chart__plot path[class*="-linePath"]' } as const;

const scenarios: BrowserScenario[] = [
  { component: "LineChart", name: "drawn", props: XY, steps: [DRAWN], regions: ["#mount"] },
  // A line, a band and an index line, each labelled in the gutter or the row
  // above the plot, and listed under the table.
  {
    component: "LineChart",
    name: "references, drawn",
    props: { ...XY, references: REFERENCES },
    steps: [DRAWN, { do: "wait", target: ".chart__reference text" }],
    regions: ["#mount"],
  },
  {
    component: "LineChart",
    name: "a legend click hides a series",
    props: XY,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="costs"]' },
      { do: "wait", target: '.chart__legend-item[data-series="costs"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  {
    component: "LineChart",
    name: "the toggle shows the table",
    props: XY,
    steps: [
      DRAWN,
      { do: "click", target: ".chart__view-toggle" },
      { do: "wait", target: 'figure.chart[data-view="table"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "LineChart",
    name: "the keyboard steps to a month",
    props: XY,
    steps: [
      DRAWN,
      { do: "focus", target: ".chart__focus" },
      { do: "press", key: "ArrowRight" },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: ".chart__plot[data-active]" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout"],
  },
];

export default scenarios;
