import type { BrowserScenario } from "./scenario.js";
import { CAMPAIGNS, DELIVERIES } from "../../src/fixtures/chartFixture.js";

/**
 * Scatter chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction Unovis animates the change, so
 * those scenarios compare the frame and leave the plot out.
 */

const SCATTER = {
  label: "Spend and revenue",
  data: CAMPAIGNS,
  x: "spend",
  y: "revenue",
  index: "campaign",
  group: "channel",
  xLabel: "Ad spend",
  yLabel: "Revenue",
  locale: "en-US",
};
const DRAWN = {
  do: "wait",
  target: '.chart__plot g[class*="-point"]:not([class*="-point-group"])',
} as const;

// A scenario's props travel in its page's URL, which Node caps at 16 KB with
// the headers, so the browser compares the first 240 deliveries; the server
// render compares all 1,200.
const HEXBIN = {
  label: "Delivery distance and time",
  data: DELIVERIES.slice(0, 240),
  x: "km",
  y: "minutes",
  variant: "hexbin",
  xLabel: "Distance (km)",
  yLabel: "Time (minutes)",
  countLabel: "Deliveries",
  locale: "en-US",
};
const HEXAGONS = { do: "wait", target: ".chart__plot .chart__hexagon" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "ScatterChart",
    name: "drawn",
    props: SCATTER,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Bubbles: each area in proportion to its orders, the largest drawn first.
  {
    component: "ScatterChart",
    name: "bubbles, drawn",
    props: { ...SCATTER, size: "orders", sizeLabel: "Orders" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // `size` sizes the bubbles and `textSize` the text: both at once, drawn alike.
  {
    component: "ScatterChart",
    name: "bubbles, large text, drawn",
    props: { ...SCATTER, size: "orders", sizeLabel: "Orders", textSize: "lg" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "ScatterChart",
    name: "a legend click hides a group",
    props: SCATTER,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="Social"]' },
      { do: "wait", target: '.chart__legend-item[data-series="Social"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "ScatterChart",
    name: "the keyboard steps to the first point",
    props: SCATTER,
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
  // A hexbin: hexagons coloured by their counts, and the scale legend.
  {
    component: "ScatterChart",
    name: "hexbin, drawn",
    props: HEXBIN,
    steps: [HEXAGONS],
    regions: ["#mount"],
  },
  {
    component: "ScatterChart",
    name: "hexbin, the keyboard steps to the last hexagon",
    props: HEXBIN,
    steps: [
      HEXAGONS,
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
