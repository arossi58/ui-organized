import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { STATUS_PAGE_CASES } from "../fixtures/blockStatusPage.js";

/**
 * StatusPage has no state: every case as rendered, then the two layouts with
 * a side under rtl, the split (its media at the end) and a column aligned to
 * the start edge.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("StatusPage", STATUS_PAGE_CASES),
  ...staticScenarios(
    "StatusPage",
    ["layout/split", "align/start", "actions"].map((name) => ({
      name: `rtl: ${name}`,
      props: propsOf(STATUS_PAGE_CASES, name),
    })),
  ).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
