import { staticScenarios, type BrowserScenario, type FormScenario } from "./scenario.js";

/**
 * The stars, and the two attributes that are not the same thing.
 *
 * `data-checked` marks the one star the value names; `data-highlighted` marks
 * every star up to it and is what the fill is drawn from. The SSR gate covers
 * these for the other three; Angular is compared in the browser only, so they
 * are repeated here.
 *
 * ── Why nothing here is clicked ─────────────────────────────────────────────
 *
 * A rating item's only content is the star icon, and the suite's stub icon set
 * deliberately has no `star` — it is the name that covers "this library has no
 * icon for that". So every item renders empty, collapses to zero size, and is
 * not clickable or hoverable in any of the four libraries. Choosing a rating,
 * arrowing between stars and the hover preview are asserted in
 * `rating-group.spec.ts` instead, where a synthetic event needs no layout.
 */
const SIZES = ["sm", "md", "lg"] as const;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("RatingGroup", [
    { name: "default" },
    { name: "with label", props: { label: "Rating" } },
    { name: "required", props: { label: "Rating", required: true } },
    { name: "helper text", props: { label: "Rating", helperText: "Out of five" } },
    { name: "error message", props: { label: "Rating", error: "Pick one" } },
    { name: "invalid without message", props: { label: "Rating", error: true } },
    { name: "helper hidden by error", props: { label: "R", helperText: "H", error: "Bad" } },
    ...SIZES.map((size) => ({ name: `size/${size}`, props: { size, label: "Rating" } })),
    { name: "variant/warning", props: { variant: "warning" } },
    // The item list comes from the machine rather than from `count` directly,
    // so a wrong count shows up as a missing or extra Item part.
    { name: "count 3", props: { count: 3 } },
    { name: "count 10", props: { count: 10 } },
    { name: "default value", props: { defaultValue: 3 } },
    { name: "controlled value", props: { value: 2 } },
    { name: "allow half", props: { allowHalf: true, defaultValue: 2.5 } },
    /** Read-only keeps one tab stop; disabled has none, and neither reaches the root. */
    { name: "read only", props: { readOnly: true, defaultValue: 4 } },
    { name: "disabled", props: { disabled: true, defaultValue: 4 } },
    { name: "named", props: { name: "score", label: "Rating" } },
  ]),
  {
    // Under rtl the stars run right to left, so ArrowLeft adds one.
    component: "RatingGroup",
    name: "rtl: ArrowLeft raises the rating",
    dir: "rtl",
    props: { label: "Rating", defaultValue: 3 },
    steps: [
      { do: "press", key: "Tab" },
      { do: "press", key: "ArrowLeft" },
      {
        do: "wait",
        target: '[data-scope="rating-group"][data-part="item"][aria-posinset="4"][data-checked]',
      },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;

/**
 * An unset rating sends an empty value rather than -1 (or 0), which a server
 * would read as an answer, and a required one blocks the submit until it is
 * rated, with the browser's message pointing at the stars.
 */
export const forms: FormScenario[] = [
  {
    component: "RatingGroup",
    name: "unset, submitted",
    props: { name: "rating", label: "Rating" },
    steps: [{ do: "submit" }],
    expect: { entries: [["rating", ""]], submitted: 1 },
  },
  {
    component: "RatingGroup",
    name: "required and unset, submitted",
    props: { name: "rating", label: "Rating", required: true },
    steps: [{ do: "submit" }],
    expect: {
      entries: [["rating", ""]],
      valid: false,
      submitted: 0,
      reportable: true,
      focus: "span[data-part=item]",
    },
  },
  {
    component: "RatingGroup",
    name: "required, rated from the keyboard, submitted",
    props: { name: "rating", label: "Rating", required: true },
    steps: [
      { do: "press", key: "Tab" },
      { do: "press", key: "End" },
      { do: "wait", target: '[data-part="item"][aria-posinset="5"][data-checked]' },
      { do: "submit" },
    ],
    expect: { entries: [["rating", "5"]], valid: true, submitted: 1 },
  },
  // Reset brings back the starting value and shows it (#320): the form's own
  // Reset button, after the value was changed, must leave the component showing
  // and sending what it started with.
  //
  {
    component: "RatingGroup",
    name: "changed, then reset",
    props: { label: "Rating", name: "rating", defaultValue: 3 },
    steps: [
      { do: "focus", target: '[data-part="item"][aria-posinset="3"]' },
      { do: "press", key: "ArrowRight" },
      { do: "reset" },
    ],
    expect: {
      entries: [["rating", "3"]],
      shows: [{ selector: '[data-part="item"][aria-checked="true"][aria-posinset="3"]', count: 1 }],
    },
  },
];
