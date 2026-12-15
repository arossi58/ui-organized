import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { LINK_PAGE_CASES } from "../fixtures/blockLinkPage.js";

/**
 * Every case once mounted, then focus on a stacked link and on an icon link:
 * LinkPage keeps no state of its own, so a focused link is the one thing a
 * static render doesn't show. The rtl scenario is the page with everything on
 * it: the avatar carries the page's direction, and a link's icon changes sides.
 */
const everything = propsOf(LINK_PAGE_CASES, "everything");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("LinkPage", LINK_PAGE_CASES),
  {
    component: "LinkPage",
    name: "a link focused",
    props: everything,
    steps: [
      { do: "focus", target: ".block-link-page__item:nth-child(2) > .block-link-page__link" },
      { do: "awaitFocus", target: ".block-link-page__item:nth-child(2)" },
    ],
    regions: ["#mount"],
  },
  {
    component: "LinkPage",
    name: "a social focused",
    props: everything,
    steps: [
      { do: "focus", target: '.block-link-page__socials [aria-label="Email"]' },
      { do: "awaitFocus", target: ".block-link-page__socials > li:first-child" },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("LinkPage", [{ name: "rtl: everything", props: everything }]).map(
    (scenario) => ({ ...scenario, dir: "rtl" as const }),
  ),
];

export default scenarios;
