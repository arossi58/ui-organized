import type { BrowserScenario } from "./scenario.js";
import { BANDED, BANDS, MONTHS, REFERENCES, SERIES } from "../../src/fixtures/chartFixture.js";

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
const ZOOM_DRAWN = { do: "wait", target: '.chart__zoom-view path[class*="-linePath"]' } as const;
const BRUSH_DRAWN = { do: "wait", target: ".chart__brush .selection" } as const;

const scenarios: BrowserScenario[] = [
  { component: "LineChart", name: "drawn", props: XY, steps: [DRAWN], regions: ["#mount"] },
  // The Download group: two buttons after the table toggle, named as a group.
  {
    component: "LineChart",
    name: "exportable, drawn",
    props: { ...XY, exportable: true },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A line, a band and an index line, each labelled in the gutter or the row
  // above the plot, and listed under the table.
  {
    component: "LineChart",
    name: "references, drawn",
    props: { ...XY, references: REFERENCES },
    steps: [DRAWN, { do: "wait", target: ".chart__reference text" }],
    regions: ["#mount"],
  },
  // Dots on every value, and each series named at its end, spread apart.
  {
    component: "LineChart",
    name: "points and end labels, drawn",
    props: { ...XY, points: true, endLabels: true },
    steps: [DRAWN, { do: "wait", target: ".chart__end-label text" }],
    regions: ["#mount"],
  },
  // A range under revenue's line, from February.
  {
    component: "LineChart",
    name: "a band, drawn",
    props: { ...XY, data: BANDED, bands: BANDS },
    steps: [DRAWN, { do: "wait", target: ".chart__series-band" }],
    regions: ["#mount"],
  },
  {
    component: "LineChart",
    name: "a reversed axis in a window, drawn",
    props: { ...XY, yReverse: true, window: 3 },
    steps: [DRAWN],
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
  // Linked cursors: a step on the lines marks February on the bars, matched by
  // value (it is the bars' first group). The plots are left out, as after any
  // interaction; what is compared is that every library marks and reads out
  // the same group, and that only the lines' live region speaks.
  {
    component: "LinkedCharts",
    name: "linked cursors, a step followed by value",
    steps: [
      DRAWN,
      { do: "wait", target: '.chart--bar path[class*="-bar"]' },
      { do: "focus", target: ".chart--line .chart__focus" },
      { do: "press", key: "ArrowRight" },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: ".chart--bar .chart__mark--active" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout", ".chart__mark--active"],
  },
  // Brush and zoom: the plot over its brush strip, every month and then a
  // range. The zoom chunk loads after the first render, so the wait is for the
  // line inside the zoom view and the brush's selection.
  {
    component: "LineChart",
    name: "zoom on, drawn",
    props: { ...XY, zoom: true },
    steps: [ZOOM_DRAWN, BRUSH_DRAWN],
    regions: ["#mount"],
  },
  {
    component: "LineChart",
    name: "a zoom range, drawn",
    props: { ...XY, zoom: true, zoomRange: { from: "Feb", to: "Mar" } },
    steps: [ZOOM_DRAWN, BRUSH_DRAWN, { do: "wait", target: ".chart__zoom-reset" }],
    regions: ["#mount"],
  },
  // Reset zoom goes once every month is back, leaving focus on the plot.
  {
    component: "LineChart",
    name: "Reset zoom shows every month",
    props: { ...XY, zoom: true, defaultZoomRange: { from: "Feb", to: "Mar" } },
    steps: [
      ZOOM_DRAWN,
      BRUSH_DRAWN,
      { do: "click", target: ".chart__zoom-reset" },
      { do: "wait", target: '.chart__plot[data-zoom-span="0-3"]' },
      { do: "awaitFocus", target: ".chart__focus" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
];

export default scenarios;
