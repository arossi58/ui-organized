import type { BrowserScenario } from "./scenario.js";
import { TEAM_TREE } from "../../src/fixtures/chartFixture.js";

/**
 * Tree chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, and d3-hierarchy's layout has no randomness, so it comes
 * out the same in every library. After an interaction the frame is compared
 * and the plot left out.
 */

const TREE = {
  label: "Teams",
  data: TEAM_TREE,
  index: "team",
  value: "people",
  indexLabel: "Team",
  valueLabel: "People",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__tree-link" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "TreeChart",
    name: "drawn",
    props: TREE,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Top down, each node a box.
  {
    component: "TreeChart",
    name: "an org chart, drawn",
    props: { ...TREE, orientation: "vertical" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // node, and the readout only has to show wherever React's does.
  {
    component: "TreeChart",
    name: "the keyboard steps to the last node",
    props: TREE,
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
