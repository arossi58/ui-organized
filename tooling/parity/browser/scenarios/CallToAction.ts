import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { CALL_TO_ACTION_CASES } from "../fixtures/blockMarketing.js";

/** Angular is compared here only; the SSR gate covers the other three. */
const scenarios: BrowserScenario[] = staticScenarios("CallToAction", CALL_TO_ACTION_CASES);

export default scenarios;
