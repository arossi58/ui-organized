import { part, staticScenarios, type BrowserScenario, type FormScenario } from "./scenario.js";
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

/**
 * Where focus goes once the banner is dismissed (#238): its button goes with
 * it, and focus moves to the nearest thing left, the first that Tab reaches
 * after the banner (here the form wrapper's Submit, the one thing after the
 * mount), rather than to the page. The forms spec checks where focus ends up
 * in each library (`expect.focus`).
 */
export const forms: FormScenario[] = [
  {
    component: "Banner",
    name: "dismissed from the keyboard: focus on what comes after it",
    props: propsOf(BANNER_CASES, "icon, action, dismissible"),
    steps: [
      { do: "focus", target: ".block-banner__dismiss" },
      { do: "awaitFocus", target: ".block-banner__dismiss" },
      { do: "press", key: "Enter" },
      { do: "awaitHidden", target: ".block-banner" },
    ],
    expect: { focus: "#parity-submit" },
  },
];
