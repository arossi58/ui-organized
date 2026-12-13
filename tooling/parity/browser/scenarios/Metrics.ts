import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { METRICS_CASES } from "../fixtures/blockMarketing.js";

/** Angular is compared here only; the SSR gate covers the other three. */
const scenarios: BrowserScenario[] = staticScenarios("Metrics", METRICS_CASES);

export default scenarios;
