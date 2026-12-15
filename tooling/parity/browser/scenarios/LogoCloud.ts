import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { LOGO_CLOUD_CASES } from "../fixtures/blockInteractive.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * A grid is static. A marquee is the library's Marquee, and Marquee.ts's
 * rules hold here: how many copies it draws is measured, and only end states
 * are compared, never a moment of the animation. Every logo appears in every
 * copy, its `item-logo` slot with it.
 *
 * Four logos are shorter than the row, so that case is compared only once a
 * third copy exists, which is the proof the track was measured. Eight are
 * longer than the row, so that case draws two copies before the measurement
 * and after it, as Marquee.ts's "no auto fill" does, and is compared as it
 * mounts: it is the case that shows the four-logo one is measuring something.
 *
 * The pause button is the Marquee's own, with Marquee's default labels:
 * LogoCloud passes none. Pressed, it holds the marquee with the pointer still
 * on it, as Marquee.ts's "held by its control" does.
 */
const filled: Step[] = [{ do: "wait", target: `${part("marquee", "content")}[data-index="2"]` }];
const control = ".marquee__control";

const scenarios: BrowserScenario[] = [
  ...staticScenarios("LogoCloud", LOGO_CLOUD_CASES).map((scenario) =>
    scenario.name === "variant/marquee" ? { ...scenario, steps: filled } : scenario,
  ),
  {
    component: "LogoCloud",
    name: "marquee paused from its button",
    props: propsOf(LOGO_CLOUD_CASES, "variant/marquee"),
    steps: [
      ...filled,
      { do: "click", target: control },
      { do: "wait", target: `${control}[aria-label="Play marquee"]` },
      { do: "wait", target: `${part("marquee", "root")}[data-paused]` },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
