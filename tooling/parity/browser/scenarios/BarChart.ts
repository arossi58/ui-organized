import type { BrowserScenario } from "./scenario.js";
import { MONTHS, SERIES } from "../../src/fixtures/chartFixture.js";

/**
 * Bar chart scenarios.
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
  series: SERIES.slice(0, 2),
  locale: "en-US",
};
const DRAWN = { do: "wait", target: '.chart__plot path[class*="-bar"]' } as const;

/** Month-on-month change: values either side of 0, so the plot draws its zero line. */
const CHANGE = [
  { month: "Jan", change: 12 },
  { month: "Feb", change: -8 },
  { month: "Mar", change: 5 },
  { month: "Apr", change: -14 },
];

const scenarios: BrowserScenario[] = [
  { component: "BarChart", name: "grouped, drawn", props: XY, steps: [DRAWN], regions: ["#mount"] },
  {
    component: "BarChart",
    name: "small text, drawn",
    props: { ...XY, textSize: "sm" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "large text, drawn",
    props: { ...XY, textSize: "lg" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // The brand palette: a class on the root that remaps the slots, so every
  // library must put it in the same place.
  {
    component: "BarChart",
    name: "brand palette, drawn",
    props: { ...XY, series: SERIES, palette: "brand" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "stacked, drawn",
    props: { ...XY, layout: "stacked" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "value labels, drawn",
    props: { ...XY, valueLabels: true },
    steps: [DRAWN, { do: "wait", target: ".chart__value-label" }],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "expanded, drawn",
    props: { ...XY, layout: "expanded" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "diverging, drawn",
    props: { ...XY, series: SERIES, layout: "diverging", orientation: "horizontal" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "horizontal, drawn",
    props: { ...XY, series: SERIES.slice(0, 1), orientation: "horizontal" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "negative values, drawn with a zero line",
    props: {
      ...XY,
      label: "Change by month",
      data: CHANGE,
      series: [{ key: "change", label: "Change" }],
    },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "BarChart",
    name: "the keyboard pins the last month",
    props: XY,
    steps: [
      DRAWN,
      { do: "focus", target: ".chart__focus" },
      { do: "press", key: "End" },
      { do: "press", key: "Enter" },
      { do: "wait", target: ".chart__plot[data-pinned]" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout", ".chart__mark--active"],
  },
  // Brush and zoom: two of the four months, wider, over the brush strip.
  {
    component: "BarChart",
    name: "a zoom range, drawn",
    props: { ...XY, zoom: true, zoomRange: { from: "Feb", to: "Mar" } },
    steps: [
      { do: "wait", target: '.chart__zoom-view path[class*="-bar"]' },
      { do: "wait", target: ".chart__brush .selection" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
