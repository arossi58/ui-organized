import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { CHANGELOG_CASES } from "../fixtures/blockChangelog.js";

/**
 * Every case once mounted, then focus on a version's link to its own release:
 * Changelog keeps no state of its own, so a focused link is the one thing a
 * static render doesn't show. (Following the link is the browser's own work,
 * a fragment navigation, and leaves the markup as it was.)
 *
 * The rtl scenarios are the layouts with a side: the rail, whose column and
 * line sit at the start, the list, whose date sits at the end, and the
 * ungrouped lines, whose Tags share a column. The markup doesn't change.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Changelog", CHANGELOG_CASES),
  {
    component: "Changelog",
    name: "a version's link focused",
    props: propsOf(CHANGELOG_CASES, "default"),
    steps: [
      { do: "focus", target: '.block-changelog__anchor[href="#v3-1-0"]' },
      { do: "awaitFocus", target: "#v3-1-0 .block-changelog__version" },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("Changelog", [
    { name: "rtl: default", props: propsOf(CHANGELOG_CASES, "default") },
    { name: "rtl: variant/list", props: propsOf(CHANGELOG_CASES, "variant/list") },
    { name: "rtl: ungrouped", props: propsOf(CHANGELOG_CASES, "ungrouped") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
