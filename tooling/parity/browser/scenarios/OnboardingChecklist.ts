import { part, type BrowserScenario } from "./scenario.js";
import { ONBOARDING_CHECKLIST_CASES } from "../fixtures/blockOnboardingChecklist.js";
import { propsOf } from "../fixtures/blockMarketing.js";

const DEFAULT = propsOf(ONBOARDING_CHECKLIST_CASES, "default");
const TOGGLE = ".block-onboarding-checklist__toggle";
/** The task toggle of the nth task (1-based). */
const task = (n: number) =>
  `.block-onboarding-checklist__task:nth-child(${n}) .block-onboarding-checklist__task-toggle`;

/**
 * Every case once mounted, a few again under rtl, then the states: the
 * header folds the checklist away and back (by pointer and by keyboard), a
 * task's title opens it and closes the one that was open, and a checkable
 * task's box, held by the page, is pressed and stays as it was. What the page hears is the ports' unit tests' to
 * check.
 */
const scenarios: BrowserScenario[] = [
  ...ONBOARDING_CHECKLIST_CASES.map(
    ({ name, props }): BrowserScenario => ({
      component: "OnboardingChecklist",
      name,
      props,
      steps: [],
      regions: ["#mount"],
    }),
  ),
  ...["default", "everything", "collapsible/false", "complete"].map(
    (name): BrowserScenario => ({
      component: "OnboardingChecklist",
      name: `rtl: ${name}`,
      dir: "rtl",
      props: propsOf(ONBOARDING_CHECKLIST_CASES, name),
      steps: [],
      regions: ["#mount"],
    }),
  ),
  {
    component: "OnboardingChecklist",
    name: "folded",
    props: DEFAULT,
    steps: [
      { do: "click", target: TOGGLE },
      { do: "wait", target: `${TOGGLE}[aria-expanded="false"]` },
      { do: "awaitHidden", target: ".block-onboarding-checklist__panel" },
    ],
    regions: ["#mount"],
  },
  {
    component: "OnboardingChecklist",
    name: "unfolded by keyboard",
    props: propsOf(ONBOARDING_CHECKLIST_CASES, "defaultOpen/false"),
    steps: [
      { do: "focus", target: TOGGLE },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${TOGGLE}[aria-expanded="true"]` },
      { do: "awaitFocus", target: TOGGLE },
    ],
    regions: ["#mount"],
  },
  {
    /** The first task opens; the second, open before, closes. */
    component: "OnboardingChecklist",
    name: "task opened",
    props: DEFAULT,
    steps: [
      { do: "click", target: task(1) },
      { do: "wait", target: `${task(1)}[aria-expanded="true"]` },
      { do: "wait", target: `${task(2)}[aria-expanded="false"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "OnboardingChecklist",
    name: "rtl: task opened",
    dir: "rtl",
    props: DEFAULT,
    steps: [
      { do: "click", target: task(1) },
      { do: "wait", target: `${task(1)}[aria-expanded="true"]` },
      { do: "wait", target: `${task(2)}[aria-expanded="false"]` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * The box is the page's: `completed` holds it, and no case listens to
     * `onTaskCheckedChange`, so a press focuses it and leaves it unticked.
     */
    component: "OnboardingChecklist",
    name: "checkbox held by the page",
    props: DEFAULT,
    steps: [
      // The root, as a person presses it: the hidden input sits over the control.
      { do: "click", target: part("checkbox", "root") },
      { do: "awaitFocus", target: `${part("checkbox", "root")} input` },
      { do: "wait", target: `${part("checkbox", "control")}[data-state="unchecked"][data-hover]` },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
