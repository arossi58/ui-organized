import type { BrowserScenario } from "./scenario.js";
import { DAY_VISITS, REGION_CHANGE } from "../../src/fixtures/chartFixture.js";

/**
 * Heatmap scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const HEATMAP = {
  label: "Visits by day",
  data: DAY_VISITS,
  x: "slot",
  y: "day",
  yLabel: "Day",
  value: "visits",
  valueLabel: "Visits",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__cell" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "HeatmapChart",
    name: "drawn",
    props: HEATMAP,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "HeatmapChart",
    name: "large text, drawn",
    props: { ...HEATMAP, textSize: "lg" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Signed values either side of 0, each written in its cell, and the scale
  // legend's middle.
  {
    component: "HeatmapChart",
    name: "diverging, with value labels, drawn",
    props: {
      ...HEATMAP,
      data: REGION_CHANGE,
      x: "quarter",
      y: "region",
      yLabel: "Region",
      value: "change",
      valueLabel: "Change",
      colorScale: "diverging",
      valueLabels: true,
      valueFormat: { style: "percent", signDisplay: "exceptZero" },
    },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // cell, and the readout only has to show wherever React's does.
  {
    component: "HeatmapChart",
    name: "the keyboard steps to the last cell",
    props: HEATMAP,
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
