import type { BrowserScenario } from "./scenario.js";
import { CHANNELS, COUNTRIES } from "../../src/fixtures/chartFixture.js";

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
  // The Download group with its own text, and the table toggle off: the
  // controls row stays for the group alone.
  {
    component: "DonutChart",
    name: "exportable without a table toggle, drawn",
    props: {
      ...DONUT,
      tableToggle: false,
      exportable: true,
      exportLabel: "Herunterladen",
      exportSvgLabel: "Als SVG",
      exportPngLabel: "Als PNG",
    },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // The brand palette has four slots, so ten countries fold to three and Other.
  {
    component: "DonutChart",
    name: "brand palette, folded, drawn",
    props: { ...DONUT, data: COUNTRIES, index: "country", palette: "brand" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // Wedges to the centre, and no centre text though some is given.
  {
    component: "DonutChart",
    name: "a pie, drawn",
    props: { ...DONUT, shape: "pie", centerValue: "100", centerLabel: "Visits" },
    steps: [DRAWN],
    regions: ["#mount"],
  },
  // The top half, flat side on the plot's foot, the total above it.
  {
    component: "DonutChart",
    name: "a half donut, drawn",
    props: { ...DONUT, angle: "half", centerValue: "100", centerLabel: "Visits" },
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
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the step,
  // and the readout only has to show wherever React's does.
  {
    component: "DonutChart",
    name: "the keyboard steps to the first slice",
    props: DONUT,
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
