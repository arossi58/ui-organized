import type { BrowserScenario } from "./scenario.js";
import { CHANNELS } from "../../src/fixtures/chartFixture.js";

/**
 * Donut chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, so nothing is caught mid-way. After an interaction Unovis
 * animates the change, and the harness does not emulate reduced motion, so
 * those scenarios compare the frame (legend, toggle, table) and leave the
 * plot out.
 */

const DONUT = {
  label: "Visits by channel",
  data: CHANNELS,
  index: "channel",
  value: "visits",
  locale: "en-US",
};
const DRAWN = { do: "wait", target: '.chart__plot path[class*="-segment"]' } as const;

const scenarios: BrowserScenario[] = [
  {
    component: "DonutChart",
    name: "drawn",
    props: { ...DONUT, centerValue: "100", centerLabel: "Visits" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  {
    component: "DonutChart",
    name: "a legend click hides a slice",
    props: DONUT,
    steps: [
      DRAWN,
      { do: "click", target: '.chart__legend-item[data-series="Direct"]' },
      { do: "wait", target: '.chart__legend-item[data-series="Direct"][aria-pressed="false"]' },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
  },
];

export default scenarios;
