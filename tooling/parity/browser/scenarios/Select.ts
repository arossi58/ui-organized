import {
  FRUIT,
  openViaTrigger,
  part,
  staticScenarios,
  type BrowserScenario,
  type FormScenario,
  type Step,
} from "./scenario.js";

/**
 * A rendered-once Select, compared in every library.
 *
 * `staticScenarios` would do, except that every Select renders the hidden
 * native control whose option text Ark Vue stringifies differently — so each of
 * these needs the same text allowance the interactive cases carry.
 */
function fieldChrome(
  cases: readonly {
    name: string;
    props: Record<string, unknown>;
    skip?: { framework: string; reason: string }[];
  }[],
): BrowserScenario[] {
  return cases.map(({ name, props, skip }) => ({
    component: "Select",
    name,
    props,
    steps: [],
    regions: ["#mount"],
    ...(skip ? { skip } : {}),
  }));
}

/** The list issues 304 and 305 were reported against. */
const COUNTRIES = [
  { value: "us", label: "United States" },
  { value: "ca", label: "Canada" },
  { value: "mx", label: "Mexico" },
];
const country = (value: string) => `${part("select", "item")}[data-value="${value}"]`;
/** Open, with Canada chosen and so highlighted, and focus in the list. */
const openOnCanada: Step[] = [
  ...openViaTrigger("select"),
  { do: "awaitFocus", target: part("select", "content") },
  { do: "wait", target: `${country("ca")}[data-highlighted]` },
];

const scenarios: BrowserScenario[] = [
  /**
   * The field chrome, which the SSR gate covers for the other three and cannot
   * cover for Angular at all.
   *
   * Every one of these is a different set of ARIA on three elements at once —
   * the trigger, the listbox and the hidden native control all point at the
   * Label part — so they are the cases where a port drops a reference and the
   * field silently loses its accessible name.
   */
  ...fieldChrome([
    { name: "with label", props: { options: FRUIT, label: "Fruit" } },
    // No Label part exists, so Ark's aria-labelledby on all three would dangle.
    { name: "no label", props: { options: FRUIT, placeholder: "Pick one" } },
    { name: "required", props: { options: FRUIT, label: "Fruit", required: true, name: "fruit" } },
    { name: "disabled", props: { options: FRUIT, label: "Fruit", disabled: true } },
    { name: "selected", props: { options: FRUIT, label: "Fruit", defaultValue: "b" } },
    // Ghost hides the label rather than dropping it, for the reason above.
    { name: "ghost", props: { options: FRUIT, label: "Fruit", variant: "ghost" } },
    {
      name: "error",
      props: { options: FRUIT, label: "Fruit", error: "Required" },
    },
  ]),
  {
    component: "Select",
    name: "open",
    props: { options: FRUIT, label: "Fruit" },
    steps: openViaTrigger("select"),
    regions: [part("select", "positioner"), "#mount"],
  },
  {
    component: "Select",
    name: "keyboard highlight",
    props: { options: FRUIT, label: "Fruit" },
    // See the Menu scenario for why focus and the result are both waited on.
    steps: [
      ...openViaTrigger("select"),
      { do: "awaitFocus", target: part("select", "content") },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${part("select", "item")}[data-highlighted]` },
    ],
    regions: [part("select", "positioner")],
  },
  {
    component: "Select",
    name: "option chosen",
    props: { options: FRUIT, label: "Fruit" },
    /**
     * The half of a select nothing else here reaches: choosing closes the
     * popup, writes the value into the hidden native control that a form would
     * submit, and puts the option's label in the trigger. All three are in
     * `#mount`, and all three are wrong in a port that only tracks its own
     * state.
     */
    steps: [
      ...openViaTrigger("select"),
      { do: "click", target: `${part("select", "item")}[data-value="b"]` },
      { do: "wait", target: `${part("select", "trigger")}[data-state="closed"]` },
    ],
    regions: ["#mount"],
  },
];

scenarios.push(
  ...staticScenarios("Select", [
    {
      name: "multiple, empty",
      props: { options: FRUIT, label: "Fruit", multiple: true, placeholder: "Pick some" },
    },
    {
      name: "multiple, chosen",
      props: {
        options: FRUIT,
        label: "Fruit",
        multiple: true,
        defaultValue: ["a", "b"],
        name: "fruit",
      },
    },
  ]),
  {
    component: "Select",
    // Choosing toggles and the list stays open: zag's closeOnSelect is !multiple.
    name: "multiple: choosing keeps the list open",
    props: { options: FRUIT, label: "Fruit", multiple: true, defaultValue: ["a"] },
    steps: [
      ...openViaTrigger("select"),
      { do: "click", target: `${part("select", "item")}[data-value="b"]` },
      { do: "wait", target: `${part("select", "item")}[data-value="b"][data-state="checked"]` },
    ],
    regions: [part("select", "positioner"), "#mount"],
  },
  {
    component: "Select",
    // A tag's remove button drops that value and leaves the rest.
    name: "multiple: a tag is removed",
    props: { options: FRUIT, label: "Fruit", multiple: true, defaultValue: ["a", "b"] },
    steps: [
      { do: "click", target: ".select-field__tags .tag__remove" },
      { do: "wait", target: `${part("select", "item")}[data-value="a"][data-state="unchecked"]` },
    ],
    regions: ["#mount"],
  },
);

/**
 * The keyboard past its first press: type-ahead and the ends of the list.
 *
 * Arrows that stop at the first and last options (zag's `loopFocus` is off for
 * a select) and type-ahead were both missing from the Angular port (#304,
 * #305). Each case waits on the state it expects, so a library that wrapped or
 * ignored the letter times out there rather than comparing two absences.
 */
scenarios.push(
  {
    component: "Select",
    name: "keyboard: ArrowDown stops at the last option",
    props: { options: COUNTRIES, label: "Country", defaultValue: "ca" },
    steps: [
      ...openOnCanada,
      { do: "press", key: "ArrowDown" },
      { do: "press", key: "ArrowDown" },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${country("mx")}[data-highlighted]` },
    ],
    regions: [part("select", "positioner")],
  },
  {
    component: "Select",
    name: "keyboard: ArrowUp stops at the first option",
    props: { options: COUNTRIES, label: "Country", defaultValue: "ca" },
    steps: [
      ...openOnCanada,
      { do: "press", key: "ArrowUp" },
      { do: "press", key: "ArrowUp" },
      { do: "press", key: "ArrowUp" },
      { do: "wait", target: `${country("us")}[data-highlighted]` },
    ],
    regions: [part("select", "positioner")],
  },
  {
    component: "Select",
    // From Canada, round the end of the list to United States: the search
    // starts after the highlighted option and wraps.
    name: "type-ahead: open, a letter highlights the next match",
    props: { options: COUNTRIES, label: "Country", defaultValue: "ca" },
    steps: [
      ...openOnCanada,
      { do: "press", key: "u" },
      { do: "wait", target: `${country("us")}[data-highlighted]` },
    ],
    regions: [part("select", "positioner")],
  },
  {
    component: "Select",
    name: "type-ahead: open, Enter chooses the match",
    props: { options: COUNTRIES, label: "Country", defaultValue: "ca" },
    steps: [
      ...openOnCanada,
      { do: "press", key: "u" },
      { do: "wait", target: `${country("us")}[data-highlighted]` },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${part("select", "trigger")}[data-state="closed"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "Select",
    // Closed, a letter on the trigger chooses without opening.
    name: "type-ahead: closed, a letter on the trigger chooses",
    props: { options: COUNTRIES, label: "Country", defaultValue: "ca" },
    steps: [
      { do: "focus", target: part("select", "trigger") },
      { do: "press", key: "m" },
      { do: "wait", target: `${country("mx")}[data-state="checked"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "Select",
    /**
     * Space mid-search is a search character, not a choice. "la" moves on to
     * Lagos (the search tries the option after the highlighted one first), and
     * a Space that chose would close the list on it; "la p" instead comes back
     * round to La Paz with the list still open.
     */
    name: "type-ahead: Space continues a search in progress",
    props: {
      options: [
        { value: "lp", label: "La Paz" },
        { value: "lg", label: "Lagos" },
        { value: "li", label: "Lima" },
      ],
      label: "City",
    },
    steps: [
      ...openViaTrigger("select"),
      { do: "awaitFocus", target: part("select", "content") },
      { do: "press", key: "l" },
      { do: "press", key: "a" },
      { do: "wait", target: `${part("select", "item")}[data-value="lg"][data-highlighted]` },
      { do: "press", key: " " },
      { do: "press", key: "p" },
      { do: "wait", target: `${part("select", "item")}[data-value="lp"][data-highlighted]` },
    ],
    regions: [part("select", "positioner"), "#mount"],
  },
);

export default scenarios;

/**
 * What a Select sends: one entry per chosen option, its value rather than its
 * label, from the hidden native select.
 */
export const forms: FormScenario[] = [
  {
    component: "Select",
    // #318: Vue's hidden <select multiple> marked no option once two were chosen.
    name: "multiple, two chosen from the start",
    props: {
      options: FRUIT,
      label: "Fruit",
      name: "fruit",
      multiple: true,
      defaultValue: ["a", "b"],
    },
    steps: [],
    expect: {
      entries: [
        ["fruit", "a"],
        ["fruit", "b"],
      ],
    },
  },
  {
    component: "Select",
    // #317: Angular's selected nothing until the value was changed by hand, so a
    // Select that started on its second option sent its first.
    name: "starts on its second option",
    props: { options: FRUIT, label: "Fruit", name: "fruit", defaultValue: "b" },
    steps: [{ do: "submit" }],
    expect: { entries: [["fruit", "b"]], submitted: 1 },
  },
  // Reset brings back the starting value and shows it (#320).
  {
    component: "Select",
    name: "changed, then reset",
    props: { options: FRUIT, label: "Fruit", name: "fruit", defaultValue: "b" },
    steps: [
      { do: "click", target: '[data-part="trigger"]' },
      { do: "click", target: '[data-part="item"][data-value="a"]' },
      { do: "reset" },
    ],
    expect: {
      entries: [["fruit", "b"]],
      shows: [{ selector: '[data-part="value-text"]', text: "Banana" }],
    },
  },
  {
    component: "Select",
    name: "multiple, changed, then reset",
    props: { options: FRUIT, label: "Fruit", name: "fruit", multiple: true, defaultValue: ["b"] },
    steps: [
      { do: "click", target: '[data-part="trigger"]' },
      { do: "click", target: '[data-part="item"][data-value="a"]' },
      { do: "press", key: "Escape" },
      { do: "reset" },
    ],
    expect: {
      entries: [["fruit", "b"]],
      shows: [{ selector: '[data-part="value-text"]', text: "Banana" }],
    },
  },
];
