import type { BrowserScenario } from "./scenario.js";
import { CASH, STATEMENT } from "../../src/fixtures/chartFixture.js";

/**
 * Waterfall chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const WATERFALL = {
  label: "Operating profit",
  data: STATEMENT,
  index: "line",
  indexLabel: "Line",
  value: "amount",
  total: "subtotal",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__waterfall-bar" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "WaterfallChart",
    name: "drawn",
    props: WATERFALL,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Steps down the plot, from an opening balance to a closing one below 0,
  // with the zero line and a reference.
  {
    component: "WaterfallChart",
    name: "horizontal, below 0, drawn",
    props: {
      ...WATERFALL,
      data: CASH,
      index: "item",
      total: "balance",
      orientation: "horizontal",
      references: [{ label: "Floor", value: -50 }],
    },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "WaterfallChart",
    name: "a legend click hides the totals",
    props: WATERFALL,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="total"]' },
      { do: "wait", target: '.chart__legend-item[data-series="total"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "WaterfallChart",
    name: "the keyboard steps to the first step",
    props: WATERFALL,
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
