import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { CONTAINER_CASES, GRID_CASES, SECTION_CASES } from "../fixtures/blockLayout.js";

/**
 * Section, Container and Grid share one docs page, so they share this file:
 * the scenario filter matches a file's slug to QUALITY_COMPONENTS, and "section"
 * is the slug all three are tested under.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Section", SECTION_CASES),
  ...staticScenarios("Container", CONTAINER_CASES),
  ...staticScenarios("Grid", GRID_CASES),
];

export default scenarios;
