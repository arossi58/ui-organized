import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { SPLIT_SECTION_CASES, propsOf } from "../fixtures/blockMarketing.js";

/**
 * Angular is compared here only; the SSR gate covers the other three. The rtl
 * scenarios change nothing in the markup: `start` and `end` are logical, so
 * the media column lands on the left for `end` and on the right for `start`,
 * and the text stays first in the document either way.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("SplitSection", SPLIT_SECTION_CASES),
  ...staticScenarios("SplitSection", [
    {
      name: "rtl: mediaPosition/start",
      props: propsOf(SPLIT_SECTION_CASES, "mediaPosition/start"),
    },
    {
      name: "rtl: mediaPosition/end",
      props: { ...propsOf(SPLIT_SECTION_CASES, "default"), mediaPosition: "end" },
    },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
