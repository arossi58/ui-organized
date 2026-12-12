import type { BrowserScenario } from "./scenario.js";
import { SCORE_SERIES, SCORES } from "../../src/fixtures/chartFixture.js";

/**
 * Radar chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the polygons animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const RADAR = {
  label: "Scores by release",
  data: SCORES,
  index: "measure",
  indexLabel: "Measure",
  series: SCORE_SERIES,
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__radar-area" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "RadarChart",
    name: "drawn",
    props: RADAR,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // The outer ring fixed at the scale's top, not the data's.
  {
    component: "RadarChart",
    name: "out of 5, drawn",
    props: { ...RADAR, max: 5 },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "RadarChart",
    name: "a legend click hides a series",
    props: RADAR,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="v2"]' },
      { do: "wait", target: '.chart__legend-item[data-series="v2"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // spoke, and the readout only has to show wherever React's does.
  {
    component: "RadarChart",
    name: "the keyboard steps to the last spoke",
    props: RADAR,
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
