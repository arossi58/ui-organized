import {
  part,
  CLICKED,
  staticScenarios,
  type BrowserScenario,
  type FormScenario,
} from "./scenario.js";

const scenarios: BrowserScenario[] = staticScenarios("Checkbox", [
  { name: "default" },
  { name: "with label", props: { label: "Accept" } },
  // Same dangling-aria-labelledby case OMIT_ARIA guards on Switch.
  { name: "no label, aria-label", props: { "aria-label": "Accept" } },
  { name: "checked", props: { defaultChecked: true, label: "Accept" } },
  // Ark folds indeterminate into the checked value; the facade keeps it a
  // separate boolean, and the indicator swaps to a dash.
  { name: "indeterminate", props: { indeterminate: true, label: "Accept" } },
  { name: "disabled", props: { disabled: true, label: "Accept" } },
  { name: "required", props: { required: true, label: "Accept" } },
  { name: "named", props: { name: "accept", label: "Accept" } },
]);

/**
 * A checkbox that has actually been clicked.
 *
 * Every case above is static, so until this one nothing in the gate had ever
 * compared a checkbox *after* a pointer had touched it — which is where the
 * libraries turn out to disagree. Found by the data table's selection scenario,
 * and moved here because it is the Checkbox's behaviour rather than the table's.
 */
scenarios.push({
  component: "Checkbox",
  name: "checked by clicking its label",
  props: { label: "Accept" },
  steps: [
    { do: "click", target: "label.checkbox" },
    { do: "wait", target: `${part("checkbox", "root")}${CLICKED}` },
  ],
  regions: ["#mount"],
});

/**
 * An indeterminate checkbox, clicked. The page owns `indeterminate`, so the box
 * stays indeterminate (#308): Svelte's became checked, because Ark's root wrote
 * the click back into its own `checked`.
 */
scenarios.push({
  component: "Checkbox",
  name: "indeterminate, clicked",
  props: { indeterminate: true, label: "Accept" },
  steps: [
    { do: "click", target: "label.checkbox" },
    { do: "wait", target: `${part("checkbox", "root")}[data-hover]` },
  ],
  regions: ["#mount"],
});

export default scenarios;

/** What a checkbox puts in its form: its name with "on" while checked, nothing while not. */
export const forms: FormScenario[] = [
  {
    component: "Checkbox",
    name: "checked by clicking, then submitted",
    props: { name: "accept", label: "Accept" },
    steps: [{ do: "click", target: "label.checkbox" }, { do: "submit" }],
    expect: { entries: [["accept", "on"]], submitted: 1 },
  },
  {
    component: "Checkbox",
    name: "unchecked by clicking",
    props: { name: "accept", label: "Accept", defaultChecked: true },
    steps: [{ do: "click", target: "label.checkbox" }],
    expect: { entries: [] },
  },
  {
    component: "Checkbox",
    // #308: the page owns `indeterminate`, so a click reports a change but the
    // box stays indeterminate, and its input stays unchecked and unsent.
    name: "indeterminate, clicked",
    props: { name: "accept", label: "Accept", indeterminate: true },
    steps: [{ do: "click", target: "label.checkbox" }],
    expect: { entries: [] },
  },
  {
    component: "Checkbox",
    name: "required and unchecked, submitted",
    props: { name: "accept", label: "Accept", required: true },
    steps: [{ do: "submit" }],
    expect: { entries: [], valid: false, submitted: 0, reportable: true },
  },
  // Reset brings back the starting value and shows it (#320).
  {
    component: "Checkbox",
    name: "changed, then reset",
    props: { name: "accept", label: "Accept", defaultChecked: true },
    steps: [{ do: "click", target: "label.checkbox" }, { do: "reset" }],
    expect: {
      entries: [["accept", "on"]],
      shows: [{ selector: '[data-part="root"][data-state="checked"]', count: 1 }],
    },
  },
];
