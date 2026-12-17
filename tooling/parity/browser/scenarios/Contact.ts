import {
  CLICKED,
  HIDDEN_SELECT_TEXT,
  part,
  staticScenarios,
  type BrowserScenario,
  type Step,
} from "./scenario.js";
import { CONTACT_CASES, CONTACT_SENDS } from "../fixtures/blockContact.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Contact and ContactDialog in the browser: their cases as rendered, and what
 * only a submit shows.
 *
 * ── Submitting ──────────────────────────────────────────────────────────────
 *
 * The block validates on submit. With errors it shows each under its field and
 * moves focus to the first invalid control, which is what every such scenario
 * waits on: the errors render and focus moves in the same tick in React, and a
 * tick apart elsewhere. A field's error leaves when the field changes, and a
 * keypress with focus in the field is the change.
 *
 * Sending is the caller's, so the fixture plays it (`respond`, see
 * blockContact.ts): `success` resets the form and moves focus to
 * `div.block-contact__alert`; `error` shows the Alert and leaves focus on the
 * button that was pressed.
 *
 * ── The dialog ──────────────────────────────────────────────────────────────
 *
 * ContactDialog renders its trigger alone until it is opened, and its popup
 * (`.block-contact-dialog`, portalled to the body) only while open. Steps wait
 * on focus before every keypress (zag listens for Escape a frame after
 * opening; see Dialog.ts).
 */
const SUBMIT = ".block-contact__submit button";
const field = (name: string) => `[data-contact-field="${name}"]`;
const control = (name: string) => `${field(name)} .field__control`;
/** Topic values are each option's position: see blockContact.ts. */
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;
const ALERT = ".block-contact__alert";
const popup = ".block-contact-dialog";

/** Submit, and wait until `name`, the first invalid field, is marked and focused. */
const submitInvalid = (name: string, target = control(name)): Step[] => [
  { do: "click", target: SUBMIT },
  { do: "wait", target: `${field(name)} [aria-invalid="true"]` },
  { do: "awaitFocus", target },
];

/** Press the trigger and wait until the dialog is open, with focus inside. */
const openDialog: Step[] = [
  { do: "click", target: part("dialog", "trigger") },
  { do: "wait", target: `${popup}[data-state="open"]` },
  { do: "awaitFocus", target: popup },
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];

const OPEN_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

/** Every Contact scenario may hold a Select: see HIDDEN_SELECT_TEXT. */
const contact = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({
  component: "Contact",
  regions: ["#mount"],
  allowTextIn: [HIDDEN_SELECT_TEXT],
  ...scenario,
});

const DEFAULT = propsOf(CONTACT_CASES, "default");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Contact", CONTACT_CASES).map((scenario) => ({
    ...scenario,
    allowTextIn: [HIDDEN_SELECT_TEXT],
  })),
  ...staticScenarios("Contact", [
    { name: "rtl: default", props: DEFAULT },
    { name: "rtl: layout/cards", props: propsOf(CONTACT_CASES, "layout/cards") },
    { name: "rtl: topics", props: propsOf(CONTACT_CASES, "topics") },
    { name: "rtl: every field", props: propsOf(CONTACT_CASES, "every field") },
  ]).map((scenario) => ({
    ...scenario,
    dir: "rtl" as const,
    allowTextIn: [HIDDEN_SELECT_TEXT],
  })),
  contact({
    name: "topic clicked",
    props: propsOf(CONTACT_CASES, "topics"),
    steps: [
      { do: "click", target: segment("1") },
      { do: "wait", target: `${segment("1")}${CLICKED}` },
      { do: "awaitFocus", target: part("segment-group", "item") },
    ],
  }),
  contact({
    name: "rtl: ArrowLeft moves the topic forward",
    dir: "rtl",
    props: propsOf(CONTACT_CASES, "topics"),
    steps: [
      { do: "click", target: segment("0") },
      { do: "wait", target: `${segment("0")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${segment("1")}[data-state="checked"]` },
    ],
  }),
  contact({
    name: "submitted empty: errors under the fields, focus on the first",
    props: DEFAULT,
    steps: submitInvalid("name"),
  }),
  contact({
    name: "submitted empty: the caller's messages",
    props: CONTACT_SENDS.messages,
    steps: submitInvalid("name"),
  }),
  contact({
    // Name is filled, so focus skips it for the Select, whose control is its trigger.
    name: "submitted empty: focus on a Select's trigger",
    props: CONTACT_SENDS.selectFirst,
    steps: submitInvalid("size", `${field("size")} .select-field__trigger`),
  }),
  contact({
    name: "an error leaves when its field changes",
    props: DEFAULT,
    steps: [
      ...submitInvalid("name"),
      { do: "press", key: "R" },
      { do: "wait", target: `${control("name")}:not([aria-invalid="true"])` },
      // The others stay.
      { do: "wait", target: `${control("email")}[aria-invalid="true"]` },
    ],
  }),
  contact({
    name: "the caller's error leaves when its field changes",
    props: propsOf(CONTACT_CASES, "errors"),
    steps: [
      { do: "focus", target: control("email") },
      { do: "awaitFocus", target: control("email") },
      { do: "press", key: "r" },
      { do: "wait", target: `${control("email")}:not([aria-invalid="true"])` },
    ],
  }),
  contact({
    // The topic goes back to its default, the fields to theirs, and focus to the Alert.
    name: "sent: the form resets and focus moves to the message",
    props: CONTACT_SENDS.success,
    steps: [
      { do: "click", target: segment("2") },
      { do: "wait", target: `${segment("2")}${CLICKED}` },
      { do: "click", target: control("message") },
      { do: "awaitFocus", target: control("message") },
      { do: "press", key: "!" },
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${ALERT}[role="status"]` },
      { do: "awaitFocus", target: ALERT },
      { do: "wait", target: `${segment("1")}[data-state="checked"]` },
    ],
  }),
  contact({
    name: "failed: the alert shows and what was typed stays",
    props: CONTACT_SENDS.error,
    steps: [
      { do: "click", target: control("message") },
      { do: "awaitFocus", target: control("message") },
      { do: "press", key: "!" },
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${ALERT} [role="alert"]` },
      { do: "awaitFocus", target: SUBMIT },
    ],
  }),
  contact({
    name: "dialog: opened",
    props: CONTACT_SENDS.dialog,
    steps: openDialog,
    regions: OPEN_REGIONS,
  }),
  contact({
    name: "rtl: dialog opened",
    dir: "rtl",
    props: CONTACT_SENDS.dialog,
    steps: openDialog,
    regions: OPEN_REGIONS,
  }),
  contact({
    name: "dialog: submitted empty",
    props: CONTACT_SENDS.dialog,
    steps: [...openDialog, ...submitInvalid("name")],
    regions: OPEN_REGIONS,
  }),
  contact({
    // Sent, and still open: closing it is the caller's.
    name: "dialog: sent, and still open",
    props: CONTACT_SENDS.dialogSuccess,
    steps: [
      ...openDialog,
      { do: "click", target: SUBMIT },
      { do: "wait", target: `${ALERT}[role="status"]` },
      { do: "awaitFocus", target: ALERT },
    ],
    regions: OPEN_REGIONS,
  }),
  contact({
    name: "dialog: Escape closes it onto its trigger, and leaves nothing behind",
    props: CONTACT_SENDS.dialog,
    steps: [
      ...openDialog,
      { do: "press", key: "Escape" },
      { do: "awaitFocus", target: part("dialog", "trigger") },
      { do: "awaitHidden", target: popup },
    ],
    hidden: [popup],
  }),
];

export default scenarios;
