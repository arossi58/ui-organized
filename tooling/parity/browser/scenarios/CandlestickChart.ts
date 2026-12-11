import type { BrowserScenario } from "./scenario.js";
import { PRICES } from "../../src/fixtures/chartFixture.js";

/**
 * Candlestick chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const CANDLESTICK = {
  label: "Share price",
  data: PRICES,
  index: "day",
  indexLabel: "Day",
  valueFormat: { style: "currency", currency: "USD" },
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__candle-body" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "CandlestickChart",
    name: "drawn",
    props: CANDLESTICK,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Every kind of reference, on both axes, and the falls hidden.
  {
    component: "CandlestickChart",
    name: "references, falls hidden, drawn",
    props: {
      ...CANDLESTICK,
      references: [
        { label: "Target", value: 190 },
        { label: "Range", from: 184, to: 188 },
        { label: "Results", axis: "index", value: "Mar 9" },
      ],
      defaultHiddenSeries: ["down"],
    },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "CandlestickChart",
    name: "a legend click hides the falls",
    props: CANDLESTICK,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="down"]' },
      { do: "wait", target: '.chart__legend-item[data-series="down"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "CandlestickChart",
    name: "the keyboard steps to the first candle",
    props: CANDLESTICK,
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
