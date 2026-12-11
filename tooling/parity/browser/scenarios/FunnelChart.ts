import type { BrowserScenario } from "./scenario.js";
import { SIGNUPS } from "../../src/fixtures/chartFixture.js";

/**
 * Funnel chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const FUNNEL = {
  label: "Sign-ups",
  data: SIGNUPS,
  index: "stage",
  indexLabel: "Stage",
  value: "people",
  valueLabel: "People",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__funnel-bar" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "FunnelChart",
    name: "drawn",
    props: FUNNEL,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Stages across, with each value over its column.
  {
    component: "FunnelChart",
    name: "vertical, drawn",
    props: { ...FUNNEL, orientation: "vertical" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // stage, and the readout only has to show wherever React's does.
  {
    component: "FunnelChart",
    name: "the keyboard steps to the last stage",
    props: FUNNEL,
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
