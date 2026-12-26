import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { ACTIVITY_FEED_CASES } from "../fixtures/blockActivityFeed.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then the states a feed has after mount: a row's link
 * and an item's button reached from the keyboard, and mark all read focused.
 * Marking all read does not change the feed by itself (the page clears what
 * is unread), so focus on the button is the state compared.
 *
 * The rtl cases change no markup of the block's own: the Avatars carry `dir`.
 */
const UNREAD = propsOf(ACTIVITY_FEED_CASES, "unread");
const ACTIVATABLE = propsOf(ACTIVITY_FEED_CASES, "activatable");

const link = (n: number) => `.block-activity-feed__item:nth-child(${n}) .block-activity-feed__link`;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("ActivityFeed", ACTIVITY_FEED_CASES),
  ...staticScenarios("ActivityFeed", [
    { name: "rtl: unread", props: UNREAD },
    { name: "rtl: groups", props: propsOf(ACTIVITY_FEED_CASES, "groups") },
    { name: "rtl: variant/timeline", props: propsOf(ACTIVITY_FEED_CASES, "variant/timeline") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "ActivityFeed",
    name: "a row's link focused",
    props: UNREAD,
    steps: [
      { do: "focus", target: link(2) },
      { do: "awaitFocus", target: link(2) },
    ],
    regions: ["#mount"],
  },
  {
    /** Tab moves from one row's link to the next: one stop per row, the detail not one. */
    component: "ActivityFeed",
    name: "Tab moves to the next row",
    props: UNREAD,
    steps: [
      { do: "focus", target: link(1) },
      { do: "press", key: "Tab" },
      { do: "awaitFocus", target: link(2) },
    ],
    regions: ["#mount"],
  },
  {
    component: "ActivityFeed",
    name: "an item's button focused",
    props: ACTIVATABLE,
    steps: [
      { do: "focus", target: link(3) },
      { do: "awaitFocus", target: `${link(3)}:is(button)` },
    ],
    regions: ["#mount"],
  },
  {
    component: "ActivityFeed",
    name: "mark all read focused",
    props: UNREAD,
    steps: [
      { do: "focus", target: ".block-activity-feed__mark-read" },
      { do: "awaitFocus", target: ".block-activity-feed__mark-read" },
    ],
    regions: ["#mount"],
  },
  {
    component: "ActivityFeed",
    name: "rtl: a row's link focused",
    dir: "rtl",
    props: UNREAD,
    steps: [
      { do: "focus", target: link(1) },
      { do: "awaitFocus", target: link(1) },
    ],
    regions: ["#mount"],
  },
  {
    /** Equal items in new objects keep each item's button, and focus on it (#269). */
    component: "ActivityFeed",
    name: "an item's button kept through equal items",
    props: ACTIVATABLE,
    steps: [
      { do: "focus", target: link(3) },
      { do: "awaitFocus", target: `${link(3)}:is(button)` },
      { do: "copyProps" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
