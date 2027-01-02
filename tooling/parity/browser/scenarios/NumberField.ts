import { part, staticScenarios, type BrowserScenario, type FormScenario } from "./scenario.js";

const SIZES = ["sm", "md", "lg"] as const;
const PRICE = { style: "currency", currency: "USD" };
const PERCENT = { style: "percent", maximumFractionDigits: 1 };
const INCREMENT = part("number-input", "increment-trigger");
const INPUT = part("number-input", "input");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("NumberField", [
    { name: "default" },
    { name: "with label", props: { label: "Quantity" } },
    { name: "required", props: { label: "Quantity", required: true } },
    { name: "helper text", props: { label: "Quantity", helperText: "How many" } },
    {
      name: "error message",
      props: { label: "Quantity", error: "Too low" },
    },
    { name: "invalid without message", props: { label: "Quantity", error: true } },
    {
      name: "helper hidden by error",
      props: { label: "Q", helperText: "H", error: "Bad" },
    },
    ...SIZES.map((size) => ({ name: `size/${size}`, props: { size, label: "Q" } })),
    /**
     * Unlike `Input`, the *field* root reports `data-disabled` here: React passes
     * `disabled` to `Field.Root`, so the label greys with the control. `readOnly`
     * and `required` are not passed on, and no part of the field reports them.
     */
    { name: "disabled", props: { label: "Quantity", disabled: true } },
    /** Read-only disables **both** steppers while the input stays focusable. */
    { name: "read only", props: { label: "Quantity", readOnly: true } },
    { name: "placeholder", props: { placeholder: "0" } },
    { name: "default value", props: { defaultValue: 3 } },
    /**
     * At a bound one stepper goes `disabled` + `data-disabled` and the other
     * stays live. The empty case above is the same rule read the other way:
     * with no `min` the decrement stepper is enabled on an empty field, because
     * the default minimum is `Number.MIN_SAFE_INTEGER` rather than zero.
     */
    { name: "at min", props: { defaultValue: 0, min: 0, max: 10 } },
    { name: "at max", props: { defaultValue: 10, min: 0, max: 10 } },
    /**
     * Out of range, which is *not* an invalid field. Zag falls back to its own
     * range check only when no Field supplies `invalid`, and here one always
     * does — so the value reports `aria-valuenow="20"` past a maximum of 10 with
     * no `data-invalid` anywhere, and only the increment stepper notices.
     */
    { name: "out of range", props: { defaultValue: 20, min: 0, max: 10 } },
    { name: "step", props: { defaultValue: 2, step: 0.5 } },
    /** A controlled empty value: `null` on the facade, an empty string in the DOM. */
    { name: "controlled null", props: { value: null } },
    { name: "controlled value", props: { value: 7 } },
    /**
     * Formatting drops the input's `pattern` — a currency string is not what
     * that regex describes — and `aria-valuenow` still carries the number the
     * formatted text stands for.
     */
    {
      name: "formatted",
      props: { defaultValue: 12, format: { style: "currency", currency: "USD" } },
    },
    /**
     * #390, #391: the number given is the number shown. A percent field given
     * 0.25 reports `aria-valuenow="0.25"`; it read "0.25" as 0.25% in the Ark
     * libraries and "25%" as 25 in Angular.
     */
    { name: "percent", props: { defaultValue: 0.25, format: PERCENT } },
    { name: "controlled percent", props: { value: 0.25, format: PERCENT } },
    { name: "controlled formatted", props: { value: 1299.5, format: PRICE } },
    { name: "named", props: { name: "qty", label: "Quantity" } },
  ]),
  {
    component: "NumberField",
    name: "incremented",
    props: { defaultValue: 3, min: 0, max: 4 },
    /**
     * One press of a stepper, which moves three things: the value, the stepper
     * that has just reached its bound, and `data-focus` on the number-input root
     * and control — a stepper hands focus to the input rather than taking it.
     */
    steps: [
      { do: "click", target: INCREMENT },
      { do: "wait", target: `${INPUT}[aria-valuenow="4"]` },
      { do: "wait", target: `${INCREMENT}[data-disabled]` },
      { do: "awaitFocus", target: INPUT },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;

/** A formatted NumberField sends its display text by default, and the number with `formValue="data"`. */
export const forms: FormScenario[] = [
  {
    component: "NumberField",
    name: "currency, as text",
    props: { name: "price", label: "Price", format: PRICE, defaultValue: 1299.5 },
    steps: [],
    expect: { entries: [["price", "$1,299.50"]] },
  },
  {
    component: "NumberField",
    name: "currency, as data",
    props: {
      name: "price",
      label: "Price",
      format: PRICE,
      defaultValue: 1299.5,
      formValue: "data",
    },
    steps: [],
    expect: { entries: [["price", "1299.5"]] },
  },
  {
    component: "NumberField",
    name: "empty, as data",
    props: { name: "price", label: "Price", format: PRICE, formValue: "data" },
    steps: [],
    expect: { entries: [["price", ""]] },
  },
  {
    component: "NumberField",
    name: "stepped up, as data",
    props: { name: "qty", label: "Quantity", defaultValue: 2, formValue: "data" },
    steps: [{ do: "click", target: "[data-part=increment-trigger]" }],
    expect: { entries: [["qty", "3"]] },
  },
  {
    component: "NumberField",
    name: "required and empty, as data, submitted",
    props: { name: "price", label: "Price", required: true, formValue: "data" },
    steps: [{ do: "submit" }],
    expect: { entries: [["price", ""]], valid: false, submitted: 0, reportable: true },
  },
  {
    component: "NumberField",
    // #306: Vue reformatted the text after every key, so with a currency format
    // the next digits landed after the decimals and "2000" became "$2.00".
    name: "currency format, retyped",
    props: {
      label: "Budget",
      name: "budget",
      defaultValue: 1299.5,
      format: { style: "currency", currency: "USD" },
    },
    steps: [
      { do: "click", target: part("number-input", "input") },
      { do: "press", key: "ControlOrMeta+a" },
      { do: "type", text: "2000" },
      { do: "press", key: "Tab" },
    ],
    expect: {
      entries: [["budget", "$2,000.00"]],
      shows: [{ selector: part("number-input", "input"), value: "$2,000.00" }],
    },
  },
  // #390, #391: a percent field given 0.25 shows 25% and sends 0.25, untouched,
  // after a blur, and after a press, which steps by one percent as zag does.
  {
    component: "NumberField",
    name: "percent, as text",
    props: { name: "rate", label: "Rate", format: PERCENT, defaultValue: 0.25 },
    steps: [],
    expect: { entries: [["rate", "25%"]] },
  },
  {
    component: "NumberField",
    name: "percent, as data",
    props: { name: "rate", label: "Rate", format: PERCENT, defaultValue: 0.25, formValue: "data" },
    steps: [],
    expect: { entries: [["rate", "0.25"]], shows: [{ selector: INPUT, value: "25%" }] },
  },
  {
    component: "NumberField",
    name: "percent, tabbed through, as data",
    props: { name: "rate", label: "Rate", format: PERCENT, defaultValue: 0.25, formValue: "data" },
    steps: [
      { do: "focus", target: INPUT },
      { do: "press", key: "Tab" },
    ],
    expect: { entries: [["rate", "0.25"]], shows: [{ selector: INPUT, value: "25%" }] },
  },
  {
    component: "NumberField",
    name: "percent, stepped up, as data",
    props: { name: "rate", label: "Rate", format: PERCENT, defaultValue: 0.25, formValue: "data" },
    steps: [{ do: "click", target: INCREMENT }],
    expect: { entries: [["rate", "0.26"]], shows: [{ selector: INPUT, value: "26%" }] },
  },
  {
    component: "NumberField",
    name: "currency, controlled, tabbed through, as data",
    props: { name: "price", label: "Price", format: PRICE, value: 1299.5, formValue: "data" },
    steps: [
      { do: "focus", target: INPUT },
      { do: "press", key: "Tab" },
    ],
    expect: { entries: [["price", "1299.5"]], shows: [{ selector: INPUT, value: "$1,299.50" }] },
  },
  // Reset brings back the starting value and shows it (#320).
  {
    component: "NumberField",
    name: "changed, then reset",
    props: { name: "qty", label: "Quantity", defaultValue: 3 },
    steps: [
      { do: "fill", target: '[data-part="input"]', text: "7" },
      { do: "press", key: "Tab" },
      { do: "reset" },
    ],
    expect: { entries: [["qty", "3"]], shows: [{ selector: '[data-part="input"]', value: "3" }] },
  },
];
