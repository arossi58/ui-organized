import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { DETAIL_HEADER_CASES } from "../fixtures/blockDetailHeader.js";

/**
 * Every case once mounted, where the countdown runs: its Timer's area, whose
 * digits and `aria-label` change every second and are captured in each
 * library's own page load, is excluded, and the Timer's root, the countdown's
 * wrapper and the placeholder's absence are compared. A countdown already
 * over is gone once mounted.
 *
 * The block has no state of its own beyond that, so there are no steps: then
 * rtl on the layouts with a side, `split` with its media at either edge, and
 * on the trail, whose chevrons mirror.
 */
const TIMER_AREA = part("timer", "area");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("DetailHeader", DETAIL_HEADER_CASES).map((scenario) =>
    scenario.name.startsWith("countdown") ? { ...scenario, exclude: TIMER_AREA } : scenario,
  ),
  ...staticScenarios("DetailHeader", [
    { name: "rtl: full", props: propsOf(DETAIL_HEADER_CASES, "full") },
    { name: "rtl: layout/split", props: propsOf(DETAIL_HEADER_CASES, "layout/split") },
    {
      name: "rtl: layout/split, media start",
      props: propsOf(DETAIL_HEADER_CASES, "layout/split, media start"),
    },
    { name: "rtl: layout/cover", props: propsOf(DETAIL_HEADER_CASES, "layout/cover") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
