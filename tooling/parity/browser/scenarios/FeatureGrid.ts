import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { FEATURE_GRID_CASES } from "../fixtures/blockMarketing.js";

/** Angular is compared here only; the SSR gate covers the other three. */
const scenarios: BrowserScenario[] = staticScenarios("FeatureGrid", FEATURE_GRID_CASES);

export default scenarios;
