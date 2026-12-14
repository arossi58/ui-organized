import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { PROFILE_HEADER_CASES } from "../fixtures/blockProfileHeader.js";

/**
 * ProfileHeader has no state: every case as rendered, then the layouts with a
 * side under rtl: the row (its actions at the end), the cover (its avatar at
 * the start) and the centred column, which has none.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("ProfileHeader", PROFILE_HEADER_CASES),
  ...staticScenarios(
    "ProfileHeader",
    ["full", "layout/cover", "align/center", "details"].map((name) => ({
      name: `rtl: ${name}`,
      props: propsOf(PROFILE_HEADER_CASES, name),
    })),
  ).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
