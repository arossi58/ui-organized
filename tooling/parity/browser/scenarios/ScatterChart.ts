import type { BrowserScenario } from "./scenario.js";
import { CAMPAIGNS } from "../../src/fixtures/chartFixture.js";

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
];

export default scenarios;
