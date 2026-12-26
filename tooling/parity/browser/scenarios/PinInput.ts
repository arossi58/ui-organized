import { part, staticScenarios, type BrowserScenario, type FormScenario } from "./scenario.js";

/**
 * The cells, and then what typing into them does.
 *
 * Almost every state here lives on the *cells* rather than on the root — the
 * per-cell `type`, `data-filled` and `aria-label`, and the one cell in the tab
 * order — so a port that got the root right and the loop wrong would pass a
 * root-only comparison. The SSR gate covers these for the other three; Angular
 * is compared in the browser only, so they are repeated here.
 */
const SIZES = ["sm", "md", "lg"] as const;
const CONTROL = part("pin-input", "control");
const cell = (index: number) => `${part("pin-input", "input")}[data-index="${index}"]`;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("PinInput", [
    { name: "default" },
    { name: "with label", props: { label: "Code" } },
    { name: "required", props: { label: "Code", required: true } },
    { name: "helper text", props: { label: "Code", helperText: "Six digits" } },
    { name: "error message", props: { label: "Code", error: "Wrong code" } },
    { name: "invalid without message", props: { label: "Code", error: true } },
    { name: "helper hidden by error", props: { label: "C", helperText: "H", error: "Bad" } },
    ...SIZES.map((size) => ({ name: `size/${size}`, props: { size, label: "Code" } })),
    { name: "variant/underline", props: { variant: "underline" } },
    // The cell count is what `length` drives: one Input part per cell, each
    // carrying its own index into the machine.
    { name: "length 6", props: { length: 6 } },
    { name: "length 1", props: { length: 1 } },
    /**
     * `mask` and `type` between them decide the input's `type`, which is the one
     * per-cell attribute the comparison actually reads: `password` when masked,
     * `tel` for digits, `text` for letters.
     */
    { name: "mask", props: { mask: true } },
    { name: "otp", props: { otp: true } },
    { name: "placeholder", props: { placeholder: "-" } },
    { name: "blur on complete", props: { blurOnComplete: true } },
    { name: "type/alphanumeric", props: { type: "alphanumeric" } },
    { name: "type/alphabetic", props: { type: "alphabetic" } },
    { name: "disabled", props: { label: "Code", disabled: true } },
    { name: "read only", props: { label: "Code", readOnly: true } },
    // The string facade is split one character per cell at the boundary; a
    // short string leaves the remaining cells empty rather than shrinking.
    { name: "default value", props: { defaultValue: "1234" } },
    { name: "controlled value", props: { value: "12" } },
    { name: "value longer than length", props: { length: 3, value: "12345" } },
    { name: "named", props: { name: "otp", label: "Code" } },
  ]),
  {
    /**
     * Two keystrokes, which is the whole of what a pin input is for and none of
     * which a static render reaches: the cell that was typed into gains
     * `data-filled`, and focus has moved on to the next one.
     */
    component: "PinInput",
    name: "typed into",
    props: { length: 4 },
    steps: [
      { do: "click", target: cell(0) },
      { do: "awaitFocus", target: CONTROL },
      { do: "press", key: "1" },
      { do: "press", key: "2" },
      { do: "wait", target: `${cell(1)}[data-filled]` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * Filling the last cell puts `data-complete` on the root, the label and
     * every cell at once — the state a caller submits on, and the only one that
     * spans all three levels of the component.
     */
    component: "PinInput",
    name: "completed",
    props: { length: 2, label: "Code" },
    steps: [
      { do: "click", target: cell(0) },
      { do: "awaitFocus", target: CONTROL },
      { do: "press", key: "1" },
      { do: "press", key: "2" },
      { do: "wait", target: `${part("pin-input", "root")}[data-complete]` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * Backspace on a cell with a digit blanks that cell and stays (#307). The
     * middle cell, because that is where blanking and zag's own splice differ:
     * blanked, 123 reads 1_3; spliced, it reads 13_ and the cell reports
     * `data-filled` from the 3 that moved into it.
     */
    component: "PinInput",
    name: "backspaced",
    // Uncontrolled: a `value` prop pins the machine to the caller's string, so
    // backspace would have nothing to change.
    props: { length: 3, defaultValue: "123" },
    steps: [
      { do: "click", target: cell(1) },
      { do: "awaitFocus", target: CONTROL },
      { do: "press", key: "Backspace" },
      { do: "wait", target: `${cell(1)}:not([data-filled])` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * Under rtl the cells run right to left, so ArrowLeft moves to the next one.
     * Focus is not in the contract; the `awaitFocus` on the second cell is the
     * assertion, and in a left-to-right reading focus would stay on the first.
     */
    component: "PinInput",
    name: "rtl: ArrowLeft moves to the next cell",
    dir: "rtl",
    props: { length: 4, defaultValue: "1234" },
    steps: [
      { do: "click", target: cell(0) },
      { do: "awaitFocus", target: cell(0) },
      { do: "press", key: "ArrowLeft" },
      { do: "awaitFocus", target: cell(1) },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;

export const forms: FormScenario[] = [
  {
    component: "PinInput",
    // #307: Backspace on the last digit used to move back too, so the 9 then
    // replaced the 2 and the code sent was 41809.
    name: "the last digit corrected",
    props: { length: 6, name: "code", defaultValue: "418023" },
    steps: [
      { do: "click", target: cell(5) },
      { do: "awaitFocus", target: CONTROL },
      { do: "press", key: "Backspace" },
      { do: "type", text: "9" },
    ],
    expect: { entries: [["code", "418029"]] },
  },
  {
    component: "PinInput",
    // From an empty cell Backspace moves back and blanks the one before it.
    // Typed back to a whole code: the three zag libraries hold an incomplete
    // one invalid (their hidden input has a length and a pattern) and Angular
    // does not, which is a gap of its own.
    name: "Backspace from an empty cell",
    props: { length: 6, name: "code", defaultValue: "41802" },
    steps: [
      { do: "click", target: cell(5) },
      { do: "awaitFocus", target: CONTROL },
      { do: "press", key: "Backspace" },
      { do: "type", text: "79" },
    ],
    expect: { entries: [["code", "418079"]] },
  },
  // Reset brings back the starting value and shows it (#320).
  {
    component: "PinInput",
    name: "changed, then reset",
    props: { label: "Code", name: "code", defaultValue: "1234" },
    steps: [
      { do: "click", target: cell(0) },
      { do: "awaitFocus", target: CONTROL },
      { do: "type", text: "9" },
      { do: "reset" },
    ],
    expect: { entries: [["code", "1234"]], shows: [{ selector: cell(0), value: "1" }] },
  },
];
