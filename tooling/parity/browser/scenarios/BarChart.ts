import type { BrowserScenario } from "./scenario.js";
import { MONTHS, SERIES } from "../../src/fixtures/chartFixture.js";

/**
 * Bar chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, so nothing is caught mid-way. After an interaction Unovis
 * animates the change, and the harness does not emulate reduced motion, so
 * those scenarios compare the frame (legend, toggle, table) and leave the
 * plot out.
 */

const XY = {
  label: "Revenue by month",
  data: MONTHS,
  index: "month",
  series: SERIES.slice(0, 2),
  locale: "en-US",
};
const DRAWN = { do: "wait", target: '.chart__plot path[class*="-bar"]' } as const;

const scenarios: BrowserScenario[] = [
  { component: "BarChart", name: "grouped, drawn", props: XY, steps: [DRAWN], regions: ["#mount"] },
  {
    component: "BarChart",
    name: "stacked, drawn",
    props: { ...XY, layout: "stacked" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "BarChart",
    name: "horizontal, drawn",
    props: { ...XY, series: SERIES.slice(0, 1), orientation: "horizontal" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
];

export default scenarios;
