import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { HERO_CASES, propsOf } from "../fixtures/blockMarketing.js";

/**
 * Angular is compared here only; the SSR gate covers the other three. The rtl
 * scenario is `align="start"`, the one layout with a side: the media sits
 * beside the text there, and under it when centred. The markup doesn't change;
 * the media lands on the left.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Hero", HERO_CASES),
  ...staticScenarios("Hero", [
    { name: "rtl: align/start with media", props: propsOf(HERO_CASES, "align/start") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
