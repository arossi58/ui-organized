import type { BrowserScenario } from "./scenario.js";
import { VISIT_FLOWS } from "../../src/fixtures/chartFixture.js";

/**
 * Sankey chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, and the layout runs a fixed number of iterations, so it
 * comes out the same in every library. After an interaction the frame is
 * compared and the plot left out.
 */

const SANKEY = {
  label: "Visits",
  data: VISIT_FLOWS,
  source: "from",
  target: "to",
  value: "visits",
  sourceLabel: "From",
  targetLabel: "To",
  valueLabel: "Visits",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__sankey-link" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "SankeyChart",
    name: "drawn",
    props: SANKEY,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "SankeyChart",
    name: "large text, drawn",
    props: { ...SANKEY, textSize: "lg" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Each column in the order given, top to bottom.
  {
    component: "SankeyChart",
    name: "a node order, drawn",
    props: { ...SANKEY, nodeOrder: ["Social", "Search", "Blog", "Pricing", "Home"] },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // flow, and the readout only has to show wherever React's does.
  {
    component: "SankeyChart",
    name: "the keyboard steps to the last flow",
    props: SANKEY,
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
