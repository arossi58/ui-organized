import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { WIZARD_CASES, type WizardCaseProps } from "../fixtures/blockWizard.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Wizard in the browser: its cases as rendered, and its steps changing.
 *
 * ── Every linear case waits ─────────────────────────────────────────────────
 *
 * A linear wizard marks the indicator's steps ahead `aria-disabled` after it
 * mounts (blockWizard.ts, "What every port has to match"), so a case with a
 * step ahead waits for the mark before it is compared. A free wizard, and one
 * on its last step, has nothing to wait for.
 *
 * ── A step change settles in three places ───────────────────────────────────
 *
 * The indicator's trigger turns `data-current` when the step does. Focus moves
 * to the new step's title and the live region is written in an effect after
 * that, so each change waits on all three, the region last.
 *
 * A step ahead in a linear wizard can't be driven here: Playwright won't click
 * an `aria-disabled` element. That a press on one does nothing is each
 * package's own test.
 */
const trigger = (index: number) => `#mount ${part("steps", "trigger")}[id$=":${index}"]`;
const FORWARD = "#mount .block-wizard__buttons button[type='submit']";
const BACK = "#mount .block-wizard__buttons button[type='button']";
const TITLE = ".block-wizard__step-title";
/** The live region is set in an effect after the change, so it settles last. */
const ANNOUNCED = "#mount .block-wizard__status:not(:empty)";
const MARKED = `#mount .steps__trigger[aria-disabled="true"]`;

/** Whether a linear wizard showing `props` has a step ahead to mark. */
function marks(props: WizardCaseProps): boolean {
  if (props.linear === false) return false;
  const at = Math.max(
    0,
    props.steps.findIndex((step) => step.id === (props.step ?? props.defaultStep)),
  );
  return at < props.steps.length - 1;
}

const settle = (props: WizardCaseProps): Step[] =>
  marks(props) ? [{ do: "wait", target: MARKED }] : [];

const wizard = (name: string, props: WizardCaseProps, steps: Step[]): BrowserScenario => ({
  component: "Wizard",
  name,
  props,
  steps: [...settle(props), ...steps],
  regions: ["#mount"],
});

/** The three places a change to step `index` settles in. */
const movedTo = (index: number): Step[] => [
  { do: "wait", target: `${trigger(index)}[data-current]` },
  { do: "awaitFocus", target: TITLE },
  { do: "wait", target: ANNOUNCED },
];

const FIRST = propsOf(WIZARD_CASES, "default");
const MIDDLE = propsOf(WIZARD_CASES, "defaultStep");
const LAST = propsOf(WIZARD_CASES, "last step");
const FREE = propsOf(WIZARD_CASES, "linear/false");
const SIDEBAR = propsOf(WIZARD_CASES, "layout/sidebar");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Wizard", WIZARD_CASES).map((scenario) => ({
    ...scenario,
    steps: settle(scenario.props as WizardCaseProps),
  })),
  ...staticScenarios("Wizard", [
    { name: "rtl: layout/sidebar", props: SIDEBAR },
    { name: "rtl: slots", props: propsOf(WIZARD_CASES, "slots") },
  ]).map((scenario) => ({
    ...scenario,
    dir: "rtl" as const,
    steps: settle(scenario.props as WizardCaseProps),
  })),
  wizard("forward clicked", FIRST, [{ do: "click", target: FORWARD }, ...movedTo(1)]),
  // Twice: the first step is behind and marked complete, and the button completes.
  wizard("forward clicked twice", FIRST, [
    { do: "click", target: FORWARD },
    ...movedTo(1),
    { do: "click", target: FORWARD },
    { do: "wait", target: `${trigger(2)}[data-current]` },
    { do: "awaitFocus", target: TITLE },
  ]),
  wizard("back clicked", MIDDLE, [{ do: "click", target: BACK }, ...movedTo(0)]),
  // Enter on the forward button submits the form, which is the same move.
  wizard("Enter submits the form", MIDDLE, [
    { do: "focus", target: FORWARD },
    { do: "press", key: "Enter" },
    ...movedTo(2),
  ]),
  // A linear indicator goes back: two steps at once, from the last to the first.
  wizard("indicator steps back", LAST, [{ do: "click", target: trigger(0) }, ...movedTo(0)]),
  wizard("free indicator jumps ahead", FREE, [{ do: "click", target: trigger(2) }, ...movedTo(2)]),
  wizard("free indicator steps back", FREE, [{ do: "click", target: trigger(0) }, ...movedTo(0)]),
  // The answer is no, so nothing moves: the wait is on the first step still being current.
  wizard("validation refuses", { ...FIRST, validate: "fail" }, [
    { do: "click", target: FORWARD },
    { do: "wait", target: `${trigger(0)}[data-current]` },
  ]),
  wizard("validation refuses a jump ahead", { ...FREE, validate: "fail" }, [
    { do: "click", target: trigger(2) },
    { do: "wait", target: `${trigger(1)}[data-current]` },
  ]),
  // The answer never comes: the forward button is loading and Back is disabled.
  wizard("validation pending", { ...MIDDLE, validate: "pending" }, [
    { do: "click", target: FORWARD },
    { do: "wait", target: `${FORWARD}[data-loading]` },
    { do: "wait", target: `${BACK}:disabled` },
  ]),
  // The last step passes: `onWizardComplete` runs and the wizard stays where it is.
  wizard("completes and stays", { ...LAST, validate: "pass" }, [
    { do: "click", target: FORWARD },
    { do: "wait", target: `${trigger(2)}[data-current]` },
  ]),
  {
    ...wizard("rtl: forward clicked", SIDEBAR, [{ do: "click", target: FORWARD }, ...movedTo(1)]),
    dir: "rtl",
  },
];

export default scenarios;
