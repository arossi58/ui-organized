import type { BrowserScenario } from "./scenario.js";
import { MONTHS } from "../../src/fixtures/chartFixture.js";

/**
 * Sparkline scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn chart is compared whole, SVG included: the first frame is drawn
 * without animation, so nothing is caught mid-way. After an interaction Unovis
 * animates the change, and the harness does not emulate reduced motion, so
 * those scenarios compare the frame (legend, toggle, table) and leave the
 * plot out.
 */

const scenarios: BrowserScenario[] = [
  {
    component: "Sparkline",
    name: "drawn",
    props: { label: "Revenue", data: MONTHS, value: "revenue", locale: "en-US" },
    steps: [{ do: "wait", target: '.sparkline__plot path[class*="-linePath"]' }],
    regions: ["#mount"],
  },
  {
    component: "Sparkline",
    name: "area, drawn",
    props: { label: "Revenue", data: MONTHS, value: "revenue", variant: "area", locale: "en-US" },
    steps: [{ do: "wait", target: '.sparkline__plot [class*="-area-component"] path' }],
    regions: ["#mount"],
  },
  {
    component: "Sparkline",
    name: "bar, drawn",
    props: { label: "Revenue", data: MONTHS, value: "revenue", variant: "bar", locale: "en-US" },
    steps: [{ do: "wait", target: '.sparkline__plot path[class*="-bar"]' }],
    regions: ["#mount"],
  },
];

export default scenarios;
