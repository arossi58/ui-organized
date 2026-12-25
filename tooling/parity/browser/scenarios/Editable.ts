import { part, staticScenarios, type BrowserScenario, type FormScenario } from "./scenario.js";

/**
 * The preview, the input, and everything about them that holds still.
 *
 * Both halves are mounted at once: the preview is `hidden` while editing, and
 * the input visually hidden while not (so a required one can be reported), so
 * what is compared here is the resting half. The SSR gate covers these for the other
 * three; Angular is compared in the browser only, so they are repeated here.
 *
 * ── The edit itself ─────────────────────────────────────────────────────────
 *
 * The last cases drive an edit: started from the Edit button and by focus, and
 * cancelled with Escape. They were left out while Ark React ran zag 1.41, which
 * did not enter edit mode at all in a real browser, so React (this gate's
 * reference) failed its own step. All four run zag 1.49 now. Committing, and
 * the finer points of each activation mode, stay in `editable.spec.ts`.
 */
const p = (name: string) => part("editable", name);
// The input is only visually hidden at rest, so the preview is what says.
const editing = `${p("preview")}[hidden]`;
const SIZES = ["sm", "md", "lg"] as const;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Editable", [
    { name: "default" },
    { name: "with label", props: { label: "Name" } },
    { name: "required", props: { label: "Name", required: true } },
    { name: "helper text", props: { label: "Name", helperText: "Click to edit" } },
    { name: "error message", props: { label: "Name", error: "Too short" } },
    { name: "invalid without message", props: { label: "Name", error: true } },
    { name: "helper hidden by error", props: { label: "N", helperText: "H", error: "Bad" } },
    ...SIZES.map((size) => ({ name: `size/${size}`, props: { size, label: "Name" } })),
    // The preview carries the value as its own text and swaps with the input on
    // edit; both are mounted, and which one is hidden is what picks between them.
    { name: "default value", props: { defaultValue: "Vinny" } },
    { name: "controlled value", props: { value: "Vinny" } },
    // Empty is a state of its own: [data-placeholder-shown] is what colors the
    // preview like a placeholder rather than like a value.
    { name: "placeholder", props: { placeholder: "Add a name" } },
    { name: "placeholder with value", props: { placeholder: "Add a name", defaultValue: "Vinny" } },
    { name: "activation/dblclick", props: { activationMode: "dblclick" } },
    { name: "activation/click", props: { activationMode: "click" } },
    { name: "activation/none", props: { activationMode: "none" } },
    { name: "submit/enter", props: { submitMode: "enter" } },
    { name: "submit/both", props: { submitMode: "both" } },
    { name: "auto resize", props: { autoResize: true, defaultValue: "Vinny" } },
    { name: "max length", props: { maxLength: 10 } },
    // The three triggers are mounted together and separated by `hidden`, so
    // this is the case that pins the whole control row.
    { name: "show controls", props: { showControls: true, defaultValue: "Vinny" } },
    ...SIZES.map((size) => ({
      name: `show controls/${size}`,
      props: { showControls: true, size },
    })),
    { name: "disabled", props: { label: "Name", disabled: true, defaultValue: "Vinny" } },
    { name: "read only", props: { label: "Name", readOnly: true, defaultValue: "Vinny" } },
    { name: "named", props: { name: "display-name", defaultValue: "Vinny" } },
  ]),
  {
    component: "Editable",
    name: "editing from the Edit button",
    props: { label: "Name", showControls: true, defaultValue: "Vinny" },
    steps: [
      { do: "click", target: p("edit-trigger") },
      { do: "wait", target: editing },
      { do: "awaitFocus", target: p("input") },
    ],
    regions: ["#mount"],
  },
  {
    component: "Editable",
    name: "editing on focus",
    props: { label: "Name", defaultValue: "Vinny" },
    steps: [
      { do: "focus", target: p("preview") },
      { do: "wait", target: editing },
      { do: "awaitFocus", target: p("input") },
    ],
    regions: ["#mount"],
  },
  {
    component: "Editable",
    name: "edit cancelled with Escape",
    props: { label: "Name", defaultValue: "Vinny" },
    steps: [
      { do: "focus", target: p("preview") },
      { do: "awaitFocus", target: p("input") },
      { do: "press", key: "Escape" },
      { do: "wait", target: `${p("preview")}:not([hidden])` },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;

/** A required, empty Editable blocks the submit and opens itself for typing, with the browser's message. */
export const forms: FormScenario[] = [
  {
    component: "Editable",
    name: "required and empty, submitted",
    props: { name: "title", label: "Name", required: true },
    steps: [{ do: "submit" }],
    expect: {
      entries: [["title", ""]],
      valid: false,
      submitted: 0,
      reportable: true,
      focus: "input[type=text][name=title][data-part=input]",
    },
  },
  {
    component: "Editable",
    name: "with a value, submitted",
    props: { name: "title", label: "Name", required: true, defaultValue: "Vinny" },
    steps: [{ do: "submit" }],
    expect: { entries: [["title", "Vinny"]], valid: true, submitted: 1 },
  },
  // Reset brings back the starting value and shows it (#320): the form's own
  // Reset button, after the value was changed, must leave the component showing
  // and sending what it started with.
  //
  {
    component: "Editable",
    name: "changed, then reset",
    props: { label: "Name", name: "person", defaultValue: "Ada" },
    steps: [
      { do: "focus", target: p("preview") },
      { do: "awaitFocus", target: p("input") },
      { do: "fill", target: p("input"), text: "Grace" },
      { do: "press", key: "Enter" },
      { do: "reset" },
    ],
    expect: { entries: [["person", "Ada"]], shows: [{ selector: p("preview"), text: "Ada" }] },
  },
];
