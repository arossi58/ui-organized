import {
  CLICKED,
  part,
  staticScenarios,
  type BrowserScenario,
  type FormScenario,
  type Step,
} from "./scenario.js";
import { AUTH_FORM_CASES, AUTH_FORM_SENDS } from "../fixtures/blockAuthForm.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * AuthForm in the browser: its cases as rendered, and what only typing and a
 * submit show.
 *
 * ── Submitting ──────────────────────────────────────────────────────────────
 *
 * The block validates on submit. With errors it shows each under its field and
 * moves focus to the first invalid one, which is what every such scenario
 * waits on: the errors render and focus moves in the same tick in React, and a
 * tick apart elsewhere. A field's error leaves when the field changes.
 *
 * Checking the values against an account is the caller's, so the fixture plays
 * it (`respond`, see blockAuthForm.ts): `submitting` loads the button and
 * disables the fields, `error` shows the Alert at the top of the form, and
 * `success` puts the message in the form's place and moves focus to it.
 *
 * ── A code ──────────────────────────────────────────────────────────────────
 *
 * A code's boxes are a PinInput, so its steps are that component's: click the
 * first box, wait for focus in the control, then one key a box. Filling the
 * last box submits the form in the same tick, unless `autoSubmit` is off.
 */
const SUBMIT = ".block-auth-form__submit button";
const field = (name: string) => `[data-auth-field="${name}"]`;
const control = (name: string) => `${field(name)} .field__control`;
const box = (index: number) =>
  `${field("code")} ${part("pin-input", "input")}[data-index="${index}"]`;
const BOXES = `${field("code")} ${part("pin-input", "control")}`;
const ALERT = ".block-auth-form__alert";
const RESULT = ".block-auth-form__result";
const REMEMBER = `.block-auth-form__remember ${part("checkbox", "root")}`;

const authForm = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({ component: "AuthForm", regions: ["#mount"], ...scenario });

/** Put focus in a field and type one character a key. */
const type = (name: string, text: string): Step[] => [
  { do: "click", target: control(name) },
  { do: "awaitFocus", target: control(name) },
  ...[...text].map((key): Step => ({ do: "press", key })),
];

/** Type a code from its first box. */
const typeCode = (text: string): Step[] => [
  { do: "click", target: box(0) },
  { do: "awaitFocus", target: BOXES },
  ...[...text].map((key): Step => ({ do: "press", key })),
];

/** Submit, and wait until `name`, the first invalid field, is marked and focused. */
const submitInvalid = (name: string, target = control(name)): Step[] => [
  { do: "click", target: SUBMIT },
  { do: "wait", target: `${field(name)} [aria-invalid="true"]` },
  { do: "awaitFocus", target },
];

const DEFAULT = propsOf(AUTH_FORM_CASES, "default");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("AuthForm", AUTH_FORM_CASES),
  ...staticScenarios("AuthForm", [
    { name: "rtl: default", props: DEFAULT },
    { name: "rtl: everything", props: propsOf(AUTH_FORM_CASES, "everything") },
    { name: "rtl: layout/split", props: propsOf(AUTH_FORM_CASES, "layout/split") },
    { name: "rtl: mode/verify", props: propsOf(AUTH_FORM_CASES, "resend, disabled") },
    { name: "rtl: status/error", props: propsOf(AUTH_FORM_CASES, "status/error") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  authForm({
    name: "submitted empty: errors under the fields, focus on the first",
    props: DEFAULT,
    steps: submitInvalid("email"),
  }),
  authForm({
    name: "rtl: submitted empty",
    dir: "rtl",
    props: DEFAULT,
    steps: submitInvalid("email"),
  }),
  authForm({
    name: "submitted empty: the caller's messages",
    props: AUTH_FORM_SENDS.messages,
    steps: submitInvalid("email"),
  }),
  authForm({
    // The email is filled, so focus skips it for the password.
    name: "submitted with no password: focus on the password",
    props: AUTH_FORM_SENDS.submitting,
    steps: submitInvalid("password"),
  }),
  authForm({
    name: "an error leaves when its field changes",
    props: DEFAULT,
    steps: [
      ...submitInvalid("email"),
      { do: "press", key: "r" },
      { do: "wait", target: `${control("email")}:not([aria-invalid="true"])` },
      // The other stays.
      { do: "wait", target: `${control("password")}[aria-invalid="true"]` },
    ],
  }),
  authForm({
    name: "the caller's error leaves when its field changes",
    props: propsOf(AUTH_FORM_CASES, "errors"),
    steps: [
      { do: "focus", target: control("email") },
      { do: "awaitFocus", target: control("email") },
      { do: "press", key: "r" },
      { do: "wait", target: `${control("email")}:not([aria-invalid="true"])` },
    ],
  }),
  authForm({
    name: "a new password too short, and a second that differs",
    props: AUTH_FORM_SENDS.reset,
    steps: [
      ...type("password", "abc"),
      ...type("confirm", "abd"),
      ...submitInvalid("password"),
      { do: "wait", target: `${control("confirm")}[aria-invalid="true"]` },
    ],
  }),
  authForm({
    // Long enough, and the second still differs: focus goes to the second.
    name: "a second password that differs: focus on it",
    props: AUTH_FORM_SENDS.reset,
    steps: [
      ...type("password", "abcdefgh"),
      ...type("confirm", "abd"),
      ...submitInvalid("confirm"),
    ],
  }),
  authForm({
    name: "the remember box ticked",
    props: propsOf(AUTH_FORM_CASES, "remember"),
    steps: [
      { do: "click", target: REMEMBER },
      { do: "wait", target: `${REMEMBER}${CLICKED}` },
    ],
  }),
  authForm({
    // The meter is the caller's judgement: typing changes nothing the block draws.
    name: "typed into a password with a strength meter",
    props: AUTH_FORM_SENDS.strength,
    steps: [
      ...type("password", "abc"),
      { do: "wait", target: '[role="meter"][aria-valuenow="2"]' },
    ],
  }),
  authForm({
    name: "submitted valid: the button loads and the fields are disabled",
    props: AUTH_FORM_SENDS.submitting,
    steps: [
      ...type("password", "abc"),
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${SUBMIT}[aria-busy="true"]` },
      { do: "wait", target: `${control("email")}:disabled` },
    ],
  }),
  authForm({
    name: "failed: the alert shows and what was typed stays",
    props: AUTH_FORM_SENDS.error,
    steps: [
      ...type("password", "abc"),
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${ALERT} [role="alert"]` },
      { do: "awaitFocus", target: SUBMIT },
    ],
  }),
  authForm({
    name: "succeeded: the message takes the form's place, and focus",
    props: AUTH_FORM_SENDS.success,
    steps: [
      ...type("password", "abc"),
      { do: "click", target: SUBMIT },
      { do: "wait", target: RESULT },
      { do: "awaitFocus", target: RESULT },
    ],
    hidden: ["form"],
  }),
  authForm({
    // Enter in a field submits, as in any form.
    name: "Enter in a field submits",
    props: AUTH_FORM_SENDS.error,
    steps: [
      ...type("password", "abc"),
      { do: "press", key: "Enter" },
      { do: "wait", target: `${ALERT} [role="alert"]` },
    ],
  }),
  authForm({
    name: "a code typed in part",
    props: AUTH_FORM_SENDS.code,
    steps: [...typeCode("12"), { do: "wait", target: `${box(1)}[data-filled]` }],
    hidden: [RESULT],
  }),
  authForm({
    name: "a code's last box filled: it submits itself",
    props: AUTH_FORM_SENDS.code,
    steps: [
      ...typeCode("1234"),
      { do: "wait", target: RESULT },
      { do: "awaitFocus", target: RESULT },
    ],
  }),
  authForm({
    name: "rtl: a code's last box filled",
    dir: "rtl",
    props: AUTH_FORM_SENDS.code,
    steps: [
      ...typeCode("1234"),
      { do: "wait", target: RESULT },
      { do: "awaitFocus", target: RESULT },
    ],
  }),
  authForm({
    name: "autoSubmit off: a whole code waits for the button",
    props: AUTH_FORM_SENDS.codeByButton,
    steps: [
      ...typeCode("1234"),
      { do: "wait", target: `${field("code")} ${part("pin-input", "root")}[data-complete]` },
    ],
    hidden: [RESULT],
  }),
  authForm({
    name: "autoSubmit off: the button sends a whole code",
    props: AUTH_FORM_SENDS.codeByButton,
    steps: [
      ...typeCode("1234"),
      { do: "wait", target: `${field("code")} ${part("pin-input", "root")}[data-complete]` },
      { do: "click", target: SUBMIT },
      { do: "wait", target: RESULT },
      { do: "awaitFocus", target: RESULT },
    ],
  }),
  authForm({
    name: "a code submitted in part: an alert under the boxes, focus on the first",
    props: AUTH_FORM_SENDS.codeByButton,
    steps: [
      ...typeCode("12"),
      { do: "wait", target: `${box(1)}[data-filled]` },
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${field("code")} .field-error[role="alert"]` },
      { do: "awaitFocus", target: box(0) },
    ],
  }),
  authForm({
    name: "a code's error leaves when a box changes",
    props: propsOf(AUTH_FORM_CASES, "errors, code"),
    steps: [...typeCode("1"), { do: "awaitHidden", target: `${field("code")} .field-error` }],
  }),
];

export default scenarios;

const RESEND = ".block-auth-form__resend button";
const SEND_AGAIN = { label: "Send a new code" };

/**
 * Where focus goes when the form takes a control away from under it (#238).
 * The request and the wait are the caller's, so each scenario plays the
 * caller with `setProps`: `resend.disabled` while a new code is on its way,
 * and `status` through `submitting` to `error` for a sign-in that failed.
 * Every field is disabled while `submitting`, which drops focus on the page;
 * the field it was sent from gets it back once the answer is in. Run in the
 * form wrapper for the forms spec's per-library check of where focus ends up
 * (`expect.focus`).
 */
export const forms: FormScenario[] = [
  {
    component: "AuthForm",
    name: "Send a new code disabled under focus: focus on the code's first box",
    props: { ...propsOf(AUTH_FORM_CASES, "mode/verify"), resend: SEND_AGAIN },
    steps: [
      { do: "focus", target: RESEND },
      { do: "awaitFocus", target: RESEND },
      { do: "press", key: "Enter" },
      { do: "setProps", props: { resend: { ...SEND_AGAIN, disabled: true } } },
      { do: "wait", target: `${RESEND}:disabled` },
    ],
    expect: { focus: "input[type=tel][data-part=input]" },
  },
  {
    component: "AuthForm",
    name: "sign-in failed: focus back in the field it was sent from",
    props: { ...AUTH_FORM_SENDS.submitting, respond: undefined, status: "idle" },
    steps: [
      ...type("password", "hunter2"),
      { do: "press", key: "Enter" },
      { do: "setProps", props: { status: "submitting" } },
      { do: "wait", target: `${control("password")}:disabled` },
      { do: "setProps", props: { status: "error" } },
      { do: "wait", target: `${control("password")}:not(:disabled)` },
    ],
    expect: { focus: "input[type=password][name=password][data-part=input]" },
  },
];
