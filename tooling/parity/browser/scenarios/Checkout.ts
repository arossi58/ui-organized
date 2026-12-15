import {
  CLICKED,
  HIDDEN_SELECT_TEXT,
  part,
  staticScenarios,
  type BrowserScenario,
  type Step,
} from "./scenario.js";
import { CHECKOUT_CASES, CHECKOUT_SENDS } from "../fixtures/blockCheckout.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Checkout in the browser: its cases as rendered, and what only a submit shows.
 *
 * ── Submitting ──────────────────────────────────────────────────────────────
 *
 * The block validates on submit. With errors it shows each under its control
 * and moves focus to the first invalid one, which is what every such scenario
 * waits on: the errors render and focus moves in the same tick in React, and a
 * tick apart elsewhere. A control's error leaves when the control changes: a
 * keypress with focus in a field, or a card chosen in a choice section.
 *
 * Taking the payment is the caller's, so the fixture plays it (`respond`, see
 * blockCheckout.ts): `submitting` loads the button and leaves every field as
 * it is, and `error` shows the Alert over the button. Neither moves focus.
 */
const SUBMIT = ".block-checkout__submit button";
const field = (name: string) => `[data-checkout-field="${name}"]`;
const control = (name: string) => `${field(name)} .field__control`;
const radio = (value: string) => `${field("delivery")} input[type="radio"][value="${value}"]`;
const card = (value: string) =>
  `${field("delivery")} ${part("radio-group", "item")}:has(input[value="${value}"])`;
const ALERT = ".block-checkout__alert";

/** A choice section's error: the group is described by it, and marks no control invalid. */
const CHOICE_ERROR = `${field("delivery")} .selection-card-group__error`;

/** Submit, and wait until `name`, the first invalid control, is marked and focused. */
const submitInvalid = (
  name: string,
  target = control(name),
  marked = `${field(name)} [aria-invalid="true"]`,
): Step[] => [
  { do: "click", target: SUBMIT },
  { do: "wait", target: marked },
  { do: "awaitFocus", target },
];

const submitNoChoice = submitInvalid("delivery", radio("standard"), CHOICE_ERROR);

/** Every Checkout scenario may hold a Select: see HIDDEN_SELECT_TEXT. */
const checkout = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({
  component: "Checkout",
  regions: ["#mount"],
  allowTextIn: [HIDDEN_SELECT_TEXT],
  ...scenario,
});

const DEFAULT = propsOf(CHECKOUT_CASES, "default");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Checkout", CHECKOUT_CASES).map((scenario) => ({
    ...scenario,
    allowTextIn: [HIDDEN_SELECT_TEXT],
  })),
  ...staticScenarios("Checkout", [
    { name: "rtl: default", props: DEFAULT },
    { name: "rtl: layout/stacked", props: propsOf(CHECKOUT_CASES, "layout/stacked") },
    { name: "rtl: status/error", props: propsOf(CHECKOUT_CASES, "status/error") },
  ]).map((scenario) => ({
    ...scenario,
    dir: "rtl" as const,
    allowTextIn: [HIDDEN_SELECT_TEXT],
  })),
  checkout({
    name: "choice clicked",
    props: DEFAULT,
    steps: [
      { do: "click", target: card("express") },
      { do: "wait", target: `${card("express")}${CLICKED}` },
    ],
  }),
  checkout({
    // A disabled card is passed over by the arrow keys.
    name: "choice moved from the keyboard, past the one that can't be chosen",
    props: propsOf(CHECKOUT_CASES, "defaultValues"),
    steps: [
      { do: "focus", target: radio("express") },
      { do: "awaitFocus", target: radio("express") },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${card("collect")}[data-state="checked"]` },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${card("standard")}[data-state="checked"]` },
    ],
  }),
  checkout({
    name: "submitted empty: errors under the controls, focus on the first",
    props: DEFAULT,
    steps: submitInvalid("email"),
  }),
  checkout({
    name: "rtl: submitted empty",
    dir: "rtl",
    props: DEFAULT,
    steps: submitInvalid("email"),
  }),
  checkout({
    name: "submitted empty: the caller's messages",
    props: CHECKOUT_SENDS.messages,
    steps: submitInvalid("email"),
  }),
  checkout({
    // The fields are filled, so focus skips them for the first radio.
    name: "submitted with no choice: focus on the first radio",
    props: CHECKOUT_SENDS.choiceFirst,
    steps: submitNoChoice,
  }),
  checkout({
    name: "submitted empty: focus on a Select's trigger",
    props: CHECKOUT_SENDS.selectFirst,
    steps: submitInvalid("country", `${field("country")} .select-field__trigger`),
  }),
  checkout({
    name: "an error leaves when its field changes",
    props: DEFAULT,
    steps: [
      ...submitInvalid("email"),
      { do: "press", key: "r" },
      { do: "wait", target: `${control("email")}:not([aria-invalid="true"])` },
      // The others stay.
      { do: "wait", target: `${control("given")}[aria-invalid="true"]` },
    ],
  }),
  checkout({
    name: "a choice section's error leaves when a card is chosen",
    props: CHECKOUT_SENDS.choiceFirst,
    steps: [
      ...submitNoChoice,
      { do: "click", target: card("collect") },
      { do: "wait", target: `${card("collect")}${CLICKED}` },
      { do: "awaitHidden", target: CHOICE_ERROR },
    ],
  }),
  checkout({
    name: "the caller's error leaves when its field changes",
    props: propsOf(CHECKOUT_CASES, "errors"),
    steps: [
      { do: "focus", target: control("email") },
      { do: "awaitFocus", target: control("email") },
      { do: "press", key: "r" },
      { do: "wait", target: `${control("email")}:not([aria-invalid="true"])` },
    ],
  }),
  checkout({
    name: "submitted valid: the button loads and the fields stay as they are",
    props: CHECKOUT_SENDS.submitting,
    steps: [
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${SUBMIT}[aria-busy="true"]` },
      { do: "awaitFocus", target: SUBMIT },
    ],
  }),
  checkout({
    name: "failed: the alert shows and what was typed stays",
    props: CHECKOUT_SENDS.error,
    steps: [
      { do: "click", target: control("line1") },
      { do: "awaitFocus", target: control("line1") },
      { do: "press", key: "!" },
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${ALERT} [role="alert"]` },
      { do: "awaitFocus", target: SUBMIT },
    ],
  }),
  checkout({
    // Enter in a field submits, as in any form.
    name: "Enter in a field submits",
    props: CHECKOUT_SENDS.error,
    steps: [
      { do: "focus", target: control("email") },
      { do: "awaitFocus", target: control("email") },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${ALERT} [role="alert"]` },
    ],
  }),
];

export default scenarios;
