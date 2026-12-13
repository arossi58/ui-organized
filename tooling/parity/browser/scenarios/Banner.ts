import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { BANNER_CASES } from "../fixtures/blockBanner.js";

/**
 * Every case once mounted, where the countdown runs: its Timer's area, whose
 * digits and `aria-label` change every second and are captured in each
 * library's own page load, is excluded, and the Timer's root, the countdown's
 * wrapper and the placeholder's absence are compared. A countdown already
 * over is gone once mounted.
 *
 * Then the dismiss button, which hides the whole banner, and rtl on the bar,
 * the one layout with a side: the dismiss button at the end edge.
 */
const TIMER_AREA = part("timer", "area");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Banner", BANNER_CASES).map((scenario) =>
    scenario.name.startsWith("countdown") ? { ...scenario, exclude: TIMER_AREA } : scenario,
  ),
  {
    component: "Banner",
    name: "dismissed",
    props: propsOf(BANNER_CASES, "icon, action, dismissible"),
    steps: [
      { do: "click", target: ".block-banner__dismiss" },
      { do: "awaitHidden", target: ".block-banner" },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("Banner", [
    {
      name: "rtl: icon, action, dismissible",
      props: propsOf(BANNER_CASES, "icon, action, dismissible"),
    },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
