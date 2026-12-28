import { staticScenarios, type BrowserScenario, type FormScenario } from "./scenario.js";
import {
  SETTINGS_SECTION_CASES,
  SETTINGS_SECTION_SENDS,
} from "../fixtures/blockSettingsSection.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * SettingsSection in the browser: its cases as rendered, and what a save and a
 * reset do.
 *
 * The values and the request are the caller's, so the fixture plays it
 * (`respond`, see blockSettingsSection.ts): a save moves `status` to the
 * case's answer and a reset moves it to `idle`. The status lines are text, and
 * a step can only wait on a selector, so each scenario waits on what the
 * buttons show instead: the save is busy while `saving`, the reset is disabled
 * for `idle`, `saving` and `saved`, and the save is disabled for `idle` alone.
 * The lines themselves are then compared as captured.
 */
const BUTTONS = ".block-settings-section__buttons";
const RESET = `${BUTTONS} > button:first-child`;
const SAVE = `${BUTTONS} > button:last-child`;
const INPUT = ".block-settings-section__controls > input.parity-input";

const settingsSection = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({ component: "SettingsSection", regions: ["#mount"], ...scenario });

const scenarios: BrowserScenario[] = [
  ...staticScenarios("SettingsSection", SETTINGS_SECTION_CASES),
  ...staticScenarios("SettingsSection", [
    { name: "rtl: default", props: propsOf(SETTINGS_SECTION_CASES, "default") },
    { name: "rtl: variant/card", props: propsOf(SETTINGS_SECTION_CASES, "variant/card") },
    { name: "rtl: layout/stacked", props: propsOf(SETTINGS_SECTION_CASES, "layout/stacked") },
    { name: "rtl: status/error", props: propsOf(SETTINGS_SECTION_CASES, "status/error") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  settingsSection({
    // Busy, not disabled: the button keeps the focus the keyboard gave it.
    name: "saved from the keyboard: the button is busy and keeps focus",
    props: SETTINGS_SECTION_SENDS.saving,
    steps: [
      { do: "focus", target: SAVE },
      { do: "awaitFocus", target: SAVE },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${SAVE}[aria-busy="true"]` },
      { do: "wait", target: `${RESET}:disabled` },
      { do: "awaitFocus", target: SAVE },
    ],
  }),
  settingsSection({
    name: "save pressed: saved",
    props: SETTINGS_SECTION_SENDS.saved,
    steps: [
      { do: "click", target: SAVE },
      { do: "wait", target: `${RESET}:disabled` },
    ],
  }),
  settingsSection({
    name: "rtl: save pressed",
    dir: "rtl",
    props: SETTINGS_SECTION_SENDS.saved,
    steps: [
      { do: "click", target: SAVE },
      { do: "wait", target: `${RESET}:disabled` },
    ],
  }),
  settingsSection({
    name: "save pressed: failed",
    props: SETTINGS_SECTION_SENDS.error,
    steps: [
      { do: "click", target: SAVE },
      { do: "wait", target: `${RESET}:not(:disabled)` },
    ],
  }),
  settingsSection({
    name: "save pressed after a failure: saved",
    props: SETTINGS_SECTION_SENDS.retry,
    steps: [
      { do: "click", target: SAVE },
      { do: "wait", target: `${RESET}:disabled` },
    ],
  }),
  settingsSection({
    name: "reset pressed: nothing left to save",
    props: SETTINGS_SECTION_SENDS.saved,
    steps: [
      { do: "click", target: RESET },
      { do: "wait", target: `${SAVE}:disabled` },
    ],
  }),
  settingsSection({
    // Enter in a field saves, through the section's form.
    name: "form: Enter in a field saves",
    props: SETTINGS_SECTION_SENDS.form,
    steps: [
      { do: "focus", target: INPUT },
      { do: "awaitFocus", target: INPUT },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${RESET}:disabled` },
    ],
  }),
  settingsSection({
    // Nothing to wait on, which is the point: the buttons stay as they were.
    name: "form: Enter with nothing to save reports nothing",
    props: SETTINGS_SECTION_SENDS.idle,
    steps: [
      { do: "focus", target: INPUT },
      { do: "awaitFocus", target: INPUT },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${SAVE}:disabled` },
    ],
  }),
];

export default scenarios;

/**
 * Where focus goes once a reset is done (#238). The fixture answers a reset
 * with `idle`, which disables Reset while it has focus; focus goes to the
 * section's first control rather than to the page. Run in the form wrapper
 * for the forms spec's per-library check of where focus ends up
 * (`expect.focus`).
 */
export const forms: FormScenario[] = [
  {
    component: "SettingsSection",
    name: "reset from the keyboard: focus on the first control",
    props: SETTINGS_SECTION_SENDS.saved,
    steps: [
      { do: "focus", target: RESET },
      { do: "awaitFocus", target: RESET },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${RESET}:disabled` },
    ],
    expect: { focus: "input[type=text]" },
  },
];
