import { part, CLICKED, staticScenarios, type BrowserScenario } from "./scenario.js";
import { PRICING_CASES } from "../fixtures/blockInteractive.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * The period switch is the library's SegmentedControl, controlled by the
 * block: the block holds the chosen period and hands it back as `value`. So a
 * port that keeps the period in the control alone passes every static case
 * and shows the old prices after a click, and these scenarios are where that
 * shows. The new period's badge beside the switch is what each one waits on:
 * it exists only once the block has rendered the period it was told about.
 *
 * Segments are found as SegmentedControl.ts finds them, by the radio id the
 * machine gives each, and a click's end state is waited on with `CLICKED`
 * (see scenario.ts): the pointer stays on the segment, and React paints the
 * click before the hover.
 *
 * No scenario presses a tier's button: it is a link, and the harness page
 * would follow it. `onTierSelect` runs after the action's own `onClick`, which
 * in Angular means the block reads the click from a controlled part rather
 * than its own `(click)` (BLOCKS.md, "Port rules"); the ports' unit tests
 * cover it.
 */
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;
const BADGE = ".block-pricing__period .tag";

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Pricing", PRICING_CASES),
  {
    component: "Pricing",
    name: "yearly chosen",
    props: propsOf(PRICING_CASES, "default"),
    steps: [
      { do: "click", target: segment("year") },
      { do: "wait", target: `${segment("year")}${CLICKED}` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "wait", target: BADGE },
    ],
    regions: ["#mount"],
  },
  {
    component: "Pricing",
    /**
     * Back to monthly from the keyboard, as the story's interaction test does
     * it: Tab reaches the checked radio, the first stop in the block, and
     * ArrowLeft checks the one before it. The badge goes with the period, and
     * no pointer is on the switch, so no segment is hovered.
     */
    name: "monthly chosen from the keyboard",
    props: propsOf(PRICING_CASES, "defaultPeriod/year"),
    steps: [
      { do: "press", key: "Tab" },
      { do: "awaitFocus", target: `${segment("year")} input[type='radio']` },
      { do: "press", key: "ArrowLeft" },
      { do: "awaitFocus", target: `${segment("month")} input[type='radio']` },
      { do: "wait", target: `${segment("month")}[data-state="checked"]` },
      { do: "awaitHidden", target: BADGE },
    ],
    regions: ["#mount"],
  },
  {
    component: "Pricing",
    /**
     * Equal tiers in new objects, as a refetch hands them over: each tier's
     * button stays the element it was, and keeps focus (#269).
     */
    name: "a tier's button kept through equal tiers",
    props: propsOf(PRICING_CASES, "default"),
    steps: [
      { do: "focus", target: ".block-pricing__action a" },
      { do: "awaitFocus", target: ".block-pricing__action a" },
      { do: "copyProps" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
