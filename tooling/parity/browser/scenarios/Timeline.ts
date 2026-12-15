import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { REVEAL_ITEMS, TIMELINE_CASES } from "../fixtures/blockTimeline.js";

const ENTRY = ".block-timeline__entry";

/**
 * Every case once mounted, then the reveal, which only the browser sees: the
 * list takes `data-revealing` and each entry on screen `data-revealed` after
 * mount, the entries below the fold stay unmarked (hidden by the stylesheet),
 * and scrolling the last into view marks it too. Ten entries in an 800px
 * window put the last few below the fold in every library alike, since the
 * markup and the stylesheet are shared.
 *
 * The rtl scenarios are the two layouts with a side: the alternating line and
 * the horizontal row. The markup doesn't change; the entries turn round.
 */
const reveal = { title: "How we got here", reveal: true, items: REVEAL_ITEMS };

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Timeline", TIMELINE_CASES),
  {
    component: "Timeline",
    name: "reveal: below the fold, after mount",
    props: reveal,
    steps: [{ do: "wait", target: `ol[data-revealing] > ${ENTRY}[data-revealed]` }],
    regions: ["#mount"],
  },
  {
    component: "Timeline",
    name: "reveal: the last entry scrolled into view",
    props: reveal,
    steps: [
      { do: "wait", target: `ol[data-revealing] > ${ENTRY}[data-revealed]` },
      { do: "hover", target: `${ENTRY}:last-child` },
      { do: "wait", target: `${ENTRY}:last-child[data-revealed]` },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("Timeline", [
    { name: "rtl: alternate, centred", props: propsOf(TIMELINE_CASES, "alternate, centred") },
    { name: "rtl: horizontal", props: propsOf(TIMELINE_CASES, "horizontal") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
