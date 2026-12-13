import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { EVENTS_CASES } from "../fixtures/blockEvents.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Events holds no state: nothing opens, filters or moves. So every case is
 * compared as it renders, and again right to left, where start and end are
 * logical and no markup changes.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Events", EVENTS_CASES),
  ...staticScenarios("Events", [
    { name: "rtl: default", props: propsOf(EVENTS_CASES, "default") },
    { name: "rtl: variant/cards", props: propsOf(EVENTS_CASES, "variant/cards") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
