import type { BrowserScenario } from "./scenario.js";
import { COMPOSED_SERIES, MONTHS, REFERENCES } from "../../src/fixtures/chartFixture.js";

/**
 * Composed chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction Unovis animates the change, so
 * those scenarios compare the frame and leave the plot out.
 */

const COMPOSED = {
  label: "Revenue, costs and refunds",
  data: MONTHS,
  index: "month",
  indexLabel: "Month",
  series: COMPOSED_SERIES,
  locale: "en-US",
};
const DRAWN = { do: "wait", target: '.chart__plot [class*="-barGroup"]' } as const;

const scenarios: BrowserScenario[] = [
  // Bars and a line on the left axis, refunds on the right, both axes' ticks
  // on one set of gridlines.
  {
    component: "ComposedChart",
    name: "drawn",
    props: COMPOSED,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A target, a band and a launch month, the target's label in the gutter
  // between the plot and the right axis.
  {
    component: "ComposedChart",
    name: "references beside the right axis, drawn",
    props: { ...COMPOSED, references: REFERENCES },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "ComposedChart",
    name: "a legend click hides a series",
    props: COMPOSED,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="refunds"]' },
      { do: "wait", target: '.chart__legend-item[data-series="refunds"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "ComposedChart",
    name: "the keyboard steps to the first month",
    props: COMPOSED,
    steps: [
      DRAWN,
      { do: "focus", target: ".chart__focus" },
      { do: "press", key: "Home" },
      { do: "wait", target: ".chart__plot[data-active]" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout"],
  },
];

export default scenarios;
