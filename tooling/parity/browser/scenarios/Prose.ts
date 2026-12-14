import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { PROSE_CASES } from "../fixtures/blockMarketing.js";

/** Angular is compared here only; the SSR gate covers the other three. */
const scenarios: BrowserScenario[] = staticScenarios("Prose", PROSE_CASES);

export default scenarios;
