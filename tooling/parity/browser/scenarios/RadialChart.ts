import type { BrowserScenario } from "./scenario.js";
import { DAY_ORDER_SERIES, DAY_ORDERS } from "../../src/fixtures/chartFixture.js";

/**
 * Radial chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const RADIAL = {
  label: "Orders through the day",
  data: DAY_ORDERS,
  index: "part",
  indexLabel: "Part of the day",
  series: DAY_ORDER_SERIES,
  locale: "en-US",
};
const BARS = { do: "wait", target: ".chart__plot .chart__radial-bar" } as const;
const LINES = { do: "wait", target: ".chart__plot .chart__radial-line" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "RadialChart",
    name: "bars, drawn",
    props: RADIAL,
    steps: [BARS],
    regions: ["#mount"],
  },
  {
    component: "RadialChart",
    name: "lines over washes, drawn",
    props: { ...RADIAL, variant: "area", max: 100 },
    steps: [LINES],
    regions: ["#mount"],
  },
  {
    component: "RadialChart",
    name: "a legend click hides a series",
    props: RADIAL,
    steps: [
      BARS,
      { do: "click", target: '.chart__legend-item[data-series="app"]' },
      { do: "wait", target: '.chart__legend-item[data-series="app"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // row, and the readout only has to show wherever React's does.
  {
    component: "RadialChart",
    name: "the keyboard steps to the last row",
    props: RADIAL,
    steps: [
      BARS,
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
