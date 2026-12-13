import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { AWARDS_CASES } from "../fixtures/blockAwards.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then a linked award focused: its ring is drawn by the
 * link's `::after` round the whole award. The rtl scenario is the list, the one
 * variant whose row has sides (badge at the start, year at the end).
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Awards", AWARDS_CASES),
  {
    component: "Awards",
    name: "a linked award focused",
    props: propsOf(AWARDS_CASES, "variant/list"),
    steps: [{ do: "focus", target: ".block-awards__link" }],
    regions: ["#mount"],
  },
  ...staticScenarios("Awards", [
    { name: "rtl: variant/list", props: propsOf(AWARDS_CASES, "variant/list") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
