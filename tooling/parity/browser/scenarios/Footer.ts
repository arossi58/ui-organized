import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { FOOTER_CASES } from "../fixtures/blockMarketing.js";

/** Angular is compared here only; the SSR gate covers the other three. */
const scenarios: BrowserScenario[] = staticScenarios("Footer", FOOTER_CASES);

export default scenarios;
