import { FRUIT, part, type BrowserScenario } from "./scenario.js";

/**
 * The field chrome, and then the popup.
 *
 * Every case below the interactive one is a different set of ARIA across three
 * elements at once — the label's `for`, the input's `aria-controls` and
 * `aria-describedby`, the trigger's conditional `aria-controls` — which is where
 * a port drops a reference and the field quietly loses its accessible name. The
 * SSR gate covers them for the other three; Angular is compared in the browser
 * only, so they are repeated here.
 *
 * `exclude` drops the positioner from the static cases, exactly as the SSR
 * spec's does. The four libraries do not agree on *where* a closed popup lives —
 * React portals it, Vue teleports, Ark Svelte renders nothing — and the harness
 * numbers every id in the document in order, so a subtree that exists in one
 * capture and not another renumbers everything after it. Dropping it before the
 * numbering compares the field on its own terms; the open case below compares
 * the popup properly, once there is one.
 */
const chrome = (name: string, props: Record<string, unknown>): BrowserScenario => ({
  component: "Combobox",
  name,
  props,
  steps: [],
  regions: ["#mount"],
  exclude: part("combobox", "positioner"),
});

const scenarios: BrowserScenario[] = [
  chrome("default", { options: FRUIT }),
  chrome("with label", { options: FRUIT, label: "Fruit" }),
  chrome("placeholder", { options: FRUIT, placeholder: "Search" }),
  chrome("required", { options: FRUIT, label: "Fruit", required: true }),
  chrome("helper text", { options: FRUIT, label: "Fruit", helperText: "Type to filter" }),
  chrome("error", { options: FRUIT, label: "Fruit", error: "Required" }),
  chrome("selected", { options: FRUIT, defaultValue: "b", label: "Fruit" }),
  chrome("disabled", { options: FRUIT, label: "Fruit", disabled: true }),
  ...(["sm", "md", "lg"] as const).map((size) =>
    chrome(`size/${size}`, { options: FRUIT, size, label: "F" }),
  ),
  {
    component: "Combobox",
    name: "open",
    props: { options: FRUIT, label: "Fruit" },
    steps: [
      { do: "click", target: part("combobox", "trigger") },
      { do: "wait", target: `${part("combobox", "content")}[data-state="open"]` },
    ],
    regions: [part("combobox", "positioner"), "#mount"],
  },
  /**
   * Opened holding a value: every option, the chosen one checked. The label in
   * the box is not a query, since zag fires no change for the text it starts
   * with; Angular filtered by it and listed the chosen option alone (#217).
   */
  {
    component: "Combobox",
    name: "open with a value",
    props: { options: FRUIT, label: "Fruit", defaultValue: "b" },
    steps: [
      { do: "click", target: part("combobox", "trigger") },
      { do: "wait", target: `${part("combobox", "content")}[data-state="open"]` },
    ],
    regions: [part("combobox", "positioner"), "#mount"],
  },
  /**
   * The value is set at mount and the options arrive 100ms later, the way a
   * saved form meets a list it fetches (see `fixtures/comboboxAsync.ts`).
   *
   * The wait *is* the assertion. An input's text is its `value` property, which
   * the contract comparison cannot see, but `:placeholder-shown` can: it stops
   * matching the moment the box holds any text. For a long time all four
   * libraries left the placeholder up over the chosen value until the combobox
   * was opened, and this step timed out naming whichever got there first. It
   * proves the box is no longer empty, not which label it shows; each
   * library's unit tests pin the label itself.
   *
   * Its own spec key rather than a prop on `Combobox`'s, because that fixture
   * is the SSR gate's and the SSR gate has no "later". In this file, so that a
   * change to Combobox selects it.
   */
  {
    component: "ComboboxAsync",
    name: "options arrive after the value",
    props: { options: FRUIT, defaultValue: "b", label: "Fruit", placeholder: "Loading" },
    steps: [{ do: "wait", target: `${part("combobox", "input")}:not(:placeholder-shown)` }],
    regions: ["#mount"],
    exclude: part("combobox", "positioner"),
  },
];

const MULTI = { options: FRUIT, label: "Fruit", multiple: true, name: "fruit" };
/** The last hidden input, which is the last value a form would submit. */
const lastValue = (v: string) =>
  `.combobox-field__root > input[type="hidden"][value="${v}"]:last-of-type`;

scenarios.push(
  chrome("multiple, empty", { ...MULTI, placeholder: "Search" }),
  chrome("multiple, chosen", { ...MULTI, defaultValue: ["a", "b"], placeholder: "Search" }),
  {
    component: "Combobox",
    // Picking toggles, clears the query and keeps the list open: zag's
    // selectionBehavior "clear" with closeOnSelect off.
    name: "multiple: choosing keeps the list open",
    props: { ...MULTI, defaultValue: ["a"] },
    steps: [
      { do: "click", target: part("combobox", "trigger") },
      { do: "wait", target: `${part("combobox", "content")}[data-state="open"]` },
      { do: "click", target: `${part("combobox", "item")}[data-value="b"]` },
      { do: "wait", target: `${part("combobox", "item")}[data-value="b"][data-state="checked"]` },
    ],
    regions: [part("combobox", "positioner"), "#mount"],
  },
  {
    component: "Combobox",
    // A tag's remove button drops that value and leaves the rest.
    name: "multiple: a tag is removed",
    props: { ...MULTI, defaultValue: ["a", "b"] },
    steps: [
      { do: "click", target: ".combobox-field__tags .tag__remove" },
      { do: "wait", target: lastValue("b") },
    ],
    regions: ["#mount"],
    exclude: part("combobox", "positioner"),
  },
  {
    component: "Combobox",
    // Backspace in an empty box removes the last value. Ours, in every library.
    name: "multiple: Backspace removes the last value",
    props: { ...MULTI, defaultValue: ["a", "b"] },
    steps: [
      { do: "focus", target: part("combobox", "input") },
      { do: "press", key: "Backspace" },
      { do: "wait", target: lastValue("a") },
    ],
    regions: ["#mount"],
    exclude: part("combobox", "positioner"),
  },
);

/**
 * More options than the list draws (#283): the first hundred, then a row that
 * says to keep typing, which is not an option. Opened holding a value past the
 * cap, that one is drawn after the hundred, since zag works the box's text out
 * from the drawn collection. The capping is core's `limitMatches`, so the four
 * libraries agree on which options are drawn; this compares how they draw them.
 */
const MANY = Array.from({ length: 150 }, (_, i) => ({ value: `v${i}`, label: `Option ${i + 1}` }));
const openMany = (name: string, props: Record<string, unknown>): BrowserScenario => ({
  component: "Combobox",
  name,
  props: { options: MANY, label: "Pick", ...props },
  steps: [
    { do: "click", target: part("combobox", "trigger") },
    { do: "wait", target: `${part("combobox", "content")}[data-state="open"]` },
    { do: "wait", target: ".combobox-popup__more" },
  ],
  regions: [part("combobox", "positioner"), "#mount"],
});
scenarios.push(
  openMany("open, more options than it draws", {}),
  openMany("open, chosen past the cap", { defaultValue: "v139" }),
);

export default scenarios;
