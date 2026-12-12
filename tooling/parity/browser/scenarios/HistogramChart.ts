import type { BrowserScenario } from "./scenario.js";
import { ORDER_VALUES } from "../../src/fixtures/chartFixture.js";

/**
 * Histogram chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const HISTOGRAM = {
  label: "Order values",
  data: ORDER_VALUES,
  value: "value",
  valueLabel: "Order value",
  group: "channel",
  locale: "en-US",
};
const BARS = { do: "wait", target: ".chart__plot .chart__histogram-bar" } as const;
const CURVES = { do: "wait", target: ".chart__plot .chart__histogram-line" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "HistogramChart",
    name: "drawn",
    props: HISTOGRAM,
    steps: [BARS],
    regions: ["#mount"],
  },
  // Each group's curve, filled, under every line.
  {
    component: "HistogramChart",
    name: "density, drawn",
    props: { ...HISTOGRAM, variant: "density" },
    steps: [CURVES],
    regions: ["#mount"],
  },
  // Each group's steps, from 0 to 100%.
  {
    component: "HistogramChart",
    name: "ecdf, drawn",
    props: { ...HISTOGRAM, variant: "ecdf" },
    steps: [CURVES],
    regions: ["#mount"],
  },
  {
    component: "HistogramChart",
    name: "a legend click hides a group",
    props: HISTOGRAM,
    steps: [
      BARS,
      { do: "click", target: '.chart__legend-item[data-series="Web"]' },
      { do: "wait", target: '.chart__legend-item[data-series="Web"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the bin,
  // and the readout only has to show wherever React's does.
  {
    component: "HistogramChart",
    name: "the keyboard steps to the last bin",
    props: HISTOGRAM,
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
  {
    component: "HistogramChart",
    name: "the keyboard steps along a density",
    props: { ...HISTOGRAM, variant: "density" },
    steps: [
      CURVES,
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
