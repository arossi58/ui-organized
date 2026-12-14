import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { BILLING_OVERVIEW_CASES } from "../fixtures/blockBillingOverview.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * BillingOverview has no state: every case as rendered, then the ones with a
 * side under rtl: the two columns, the rows of the next invoice, a plan's
 * price beside its name and the meters' values at the end of their labels.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("BillingOverview", BILLING_OVERVIEW_CASES),
  ...staticScenarios(
    "BillingOverview",
    ["everything", "usage, edges", "payment, full", "columns/1"].map((name) => ({
      name: `rtl: ${name}`,
      props: propsOf(BILLING_OVERVIEW_CASES, name),
    })),
  ).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
