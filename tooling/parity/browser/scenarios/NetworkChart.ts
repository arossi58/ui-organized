import type { BrowserScenario } from "./scenario.js";
import { REVIEW_LINKS, REVIEW_PEOPLE } from "../../src/fixtures/chartFixture.js";

/**
 * Network chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, and d3-force runs a fixed number of ticks from a seeded
 * generator, so the layout comes out the same in every library. After an
 * interaction the frame is compared and the plot left out.
 */

const NETWORK = {
  label: "Reviews",
  data: REVIEW_PEOPLE,
  links: REVIEW_LINKS,
  index: "name",
  group: "team",
  source: "from",
  target: "to",
  value: "reviews",
  groupLabel: "Team",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__network-link" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "NetworkChart",
    name: "drawn",
    props: NETWORK,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A group hidden from the legend: its nodes and their links go, and
  // nothing else moves.
  {
    component: "NetworkChart",
    name: "a group hidden, drawn",
    props: { ...NETWORK, defaultHiddenSeries: ["Docs"] },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // node, and the readout only has to show wherever React's does.
  {
    component: "NetworkChart",
    name: "the keyboard steps to the last node",
    props: NETWORK,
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
