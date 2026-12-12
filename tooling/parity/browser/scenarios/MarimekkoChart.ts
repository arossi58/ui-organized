import type { BrowserScenario } from "./scenario.js";
import { CHANNEL_LINES, LINE_SERIES } from "../../src/fixtures/chartFixture.js";

/**
 * Marimekko chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const MARIMEKKO = {
  label: "Revenue by channel",
  data: CHANNEL_LINES,
  index: "channel",
  indexLabel: "Channel",
  series: LINE_SERIES,
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__marimekko-cell" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "MarimekkoChart",
    name: "drawn",
    props: MARIMEKKO,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A series hidden from the start: the columns laid out from the rest, each
  // series in its own colour still.
  {
    component: "MarimekkoChart",
    name: "a hidden series, drawn",
    props: { ...MARIMEKKO, defaultHiddenSeries: ["gardens"] },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // cell, and the readout only has to show wherever React's does.
  {
    component: "MarimekkoChart",
    name: "the keyboard steps to a cell",
    props: MARIMEKKO,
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
