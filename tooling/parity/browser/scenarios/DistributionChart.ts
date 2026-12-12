import type { BrowserScenario } from "./scenario.js";
import { WAITS } from "../../src/fixtures/chartFixture.js";

/**
 * Distribution chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation. After an interaction the marks animate, so those
 * scenarios compare the frame and leave the plot out.
 */

const WAIT_TIMES = {
  label: "Ticket waits",
  data: WAITS,
  index: "day",
  indexLabel: "Day",
  value: "minutes",
  valueLabel: "Minutes",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: ".chart__plot .chart__distribution-group" } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "DistributionChart",
    name: "drawn",
    props: WAIT_TIMES,
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "DistributionChart",
    name: "violin, drawn",
    props: { ...WAIT_TIMES, variant: "violin" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "DistributionChart",
    name: "ridgeline, drawn",
    props: { ...WAIT_TIMES, variant: "ridgeline" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Dodged in px, so the same layout in every library is the same swarm.
  {
    component: "DistributionChart",
    name: "beeswarm, drawn",
    props: { ...WAIT_TIMES, variant: "beeswarm" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // group, and the readout only has to show wherever React's does.
  {
    component: "DistributionChart",
    name: "the keyboard steps to the last group",
    props: WAIT_TIMES,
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
