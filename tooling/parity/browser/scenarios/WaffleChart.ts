import type { BrowserScenario } from "./scenario.js";
import { CHANNELS } from "../../src/fixtures/chartFixture.js";

/**
 * Waffle scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const WAFFLE = {
  label: "Visits by channel",
  data: CHANNELS,
  index: "channel",
  value: "visits",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__waffle-cell" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "WaffleChart",
    name: "drawn",
    props: WAFFLE,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // One share of a fixed whole: the squares past it are left unfilled.
  {
    component: "WaffleChart",
    name: "one share of a total, drawn",
    props: { ...WAFFLE, data: CHANNELS.slice(0, 1), total: 200 },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "WaffleChart",
    name: "a legend click hides a part",
    props: WAFFLE,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="Direct"]' },
      { do: "wait", target: '.chart__legend-item[data-series="Direct"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // part, and the readout only has to show wherever React's does.
  {
    component: "WaffleChart",
    name: "the keyboard steps to the last part",
    props: WAFFLE,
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
