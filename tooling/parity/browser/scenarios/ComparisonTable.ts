import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { COMPARISON_TABLE_CASES } from "../fixtures/blockInteractive.js";

/**
 * Static only. The table's one interaction is the scroller, a focusable group
 * the arrow keys scroll sideways when the plans don't fit, and neither its
 * focus nor its `scrollLeft` reaches the DOM contract: focusing it adds no
 * attribute, and the stories' interaction tests measure the scroll. So a
 * scenario with steps would compare exactly what these do.
 *
 * Angular is compared here only; the SSR gate covers the other three.
 */
const scenarios: BrowserScenario[] = staticScenarios("ComparisonTable", COMPARISON_TABLE_CASES);

export default scenarios;
