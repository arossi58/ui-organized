import { part, type BrowserScenario, type FormScenario } from "./scenario.js";

/**
 * The other date component — Ark's own, not the hand-written calendar.
 *
 * DatePicker delegates its whole grid to `@ark-ui/*`'s DatePicker machine, so
 * unlike DateInput's popup there is no port to catch out here. What there *is*
 * is a surface the SSR gate excludes as portalled and never sees at all: six
 * table rows of `table-cell-trigger`s carrying `data-selected`,
 * `data-outside-range`, `data-today`, `data-in-range`, `data-weekend` and
 * `data-disabled` — the attributes DatePicker.css paints with, and the ones a
 * mis-assembled `Table` / `TableBody` / `TableCell` tree would silently drop.
 */

const p = (name: string) => part("date-picker", name);

/**
 * Everything inside the popup except the `view` wrapper's own attributes.
 *
 * That one difference is wrapper-level and was checked against the installed
 * packages: zag emits `data-view` from `getViewProps`, but `@ark-ui/react`'s
 * `DatePickerView` does not call `getViewProps` at all (it spreads the anatomy
 * attrs and computes `hidden` by hand), where the Svelte and Vue wrappers do.
 * So React alone renders `<div data-scope="date-picker" data-part="view">`
 * with no `data-view`. It is invisible either way: nothing in DatePicker.css
 * selects on it.
 *
 * Rather than allow an attribute across the whole scenario (`allow` is
 * per-attribute, not per-element), the regions name what *is* compared: the
 * table whole, the month label, the view trigger and both nav buttons, which
 * between them are every element in the popup but the wrapper.
 *
 * The view trigger was left out too while the libraries ran different zag
 * minors (1.41 asked `translations.viewTrigger(view)`, 1.43 added the next
 * view). They all run one machine now, so it is compared like the rest.
 */
const POPUP = [
  p("table"),
  p("range-text"),
  p("view-trigger"),
  p("prev-trigger"),
  p("next-trigger"),
];

const scenarios: BrowserScenario[] = [
  {
    component: "DatePicker",
    name: "open",
    props: { label: "Date", defaultValue: ["2024-03-15"] },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
    ],
    // `#mount` as well: the control and its trigger take `data-state="open"`,
    // and the input the machine writes the formatted value into lives there.
    regions: [...POPUP, "#mount"],
  },
  {
    component: "DatePicker",
    name: "range open",
    /**
     * Range mode is the only state that produces `data-in-range` on the cells
     * *and* a second input in the control — the two halves of `selectionMode`,
     * one of them portalled and so never yet compared.
     */
    props: {
      label: "Stay",
      selectionMode: "range",
      defaultValue: ["2024-03-05", "2024-03-12"],
    },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
    ],
    regions: [...POPUP, "#mount"],
    stylesheets: ["DatePicker/DatePicker.css"],
  },
  {
    component: "DatePicker",
    name: "month paged",
    props: { label: "Date", defaultValue: ["2024-03-15"] },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
      { do: "click", target: p("next-trigger") },
      // The month label is the machine's own answer to "which month is this",
      // so waiting on it is waiting on the paging rather than on a frame.
      { do: "wait", target: `${p("range-text")}:text-is("April 2024")` },
    ],
    // The selected day is now off-screen, so the grid has to be right about a
    // month it holds no value for.
    regions: POPUP,
  },
  {
    component: "DatePicker",
    name: "bounded",
    /**
     * `min`/`max` inside the visible month, which is what turns cells
     * `data-unavailable` without making them outside-range — two different
     * attributes with two different rules in DatePicker.css, and the pair a
     * port that conflated "not in this month" with "not selectable" would
     * collapse into one.
     */
    props: { label: "Date", defaultValue: ["2024-03-15"], min: "2024-03-10", max: "2024-03-20" },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
    ],
    regions: POPUP,
  },
  /**
   * Picking a day, which no scenario did until Angular was found refusing every
   * day (#303): the gate compared the open calendar, which was right, and never
   * clicked inside it. The contract holds attributes rather than the input's
   * value, so each one reopens the calendar and compares the grid, where
   * `data-selected` says which day was picked.
   */
  {
    component: "DatePicker",
    name: "a day picked, then reopened",
    props: { label: "Date", defaultValue: ["2024-03-15"] },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
      { do: "click", target: `${p("table-cell-trigger")}[data-value="2024-03-20"]` },
      { do: "wait", target: `${p("trigger")}[data-state="closed"]` },
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("table-cell-trigger")}[data-value="2024-03-20"][data-selected]` },
    ],
    regions: [...POPUP, "#mount"],
  },
  {
    component: "DatePicker",
    name: "multiple: two days picked",
    props: { label: "Dates", selectionMode: "multiple", defaultValue: ["2024-03-15"] },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
      { do: "click", target: `${p("table-cell-trigger")}[data-value="2024-03-20"]` },
      { do: "wait", target: `${p("table-cell-trigger")}[data-value="2024-03-20"][data-selected]` },
      { do: "click", target: `${p("table-cell-trigger")}[data-value="2024-03-15"]` },
      {
        do: "wait",
        target: `${p("table-cell-trigger")}[data-value="2024-03-15"]:not([data-selected])`,
      },
    ],
    regions: POPUP,
  },
  {
    component: "DatePicker",
    name: "range: a new range picked, then reopened",
    props: {
      label: "Stay",
      selectionMode: "range",
      defaultValue: ["2024-03-05", "2024-03-12"],
    },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
      { do: "click", target: `${p("table-cell-trigger")}[data-value="2024-03-20"]` },
      { do: "wait", target: `${p("table-cell-trigger")}[data-value="2024-03-20"][data-selected]` },
      { do: "click", target: `${p("table-cell-trigger")}[data-value="2024-03-24"]` },
      { do: "wait", target: `${p("trigger")}[data-state="closed"]` },
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("table-cell-trigger")}[data-value="2024-03-24"][data-in-range]` },
    ],
    regions: [...POPUP, "#mount"],
    stylesheets: ["DatePicker/DatePicker.css"],
  },
];

export default scenarios;

/** A DatePicker sends its display text by default, and ISO dates with `formValue="data"`. */
export const forms: FormScenario[] = [
  {
    component: "DatePicker",
    name: "a date, as text",
    props: { name: "when", label: "Date", locale: "en-US", defaultValue: ["2026-03-14"] },
    steps: [],
    expect: { entries: [["when", "03/14/2026"]] },
  },
  {
    component: "DatePicker",
    name: "a date, as data",
    props: {
      name: "when",
      label: "Date",
      locale: "en-US",
      defaultValue: ["2026-03-14"],
      formValue: "data",
    },
    steps: [],
    expect: { entries: [["when", "2026-03-14"]] },
  },
  {
    component: "DatePicker",
    name: "no date, as data",
    props: { name: "when", label: "Date", locale: "en-US", formValue: "data" },
    steps: [],
    expect: { entries: [["when", ""]] },
  },
  {
    component: "DatePicker",
    name: "a range, as data",
    props: {
      name: "when",
      label: "Dates",
      locale: "en-US",
      selectionMode: "range",
      defaultValue: ["2026-03-14", "2026-03-20"],
      formValue: "data",
    },
    steps: [],
    expect: {
      entries: [
        ["when", "2026-03-14"],
        ["when", "2026-03-20"],
      ],
    },
  },
  {
    component: "DatePicker",
    name: "several dates, as data",
    props: {
      name: "when",
      label: "Dates",
      locale: "en-US",
      selectionMode: "multiple",
      defaultValue: ["2026-03-14", "2026-03-20"],
      formValue: "data",
    },
    steps: [],
    expect: {
      entries: [
        ["when", "2026-03-14"],
        ["when", "2026-03-20"],
      ],
    },
  },
  // Reset brings back the starting value and shows it (#320): the form's own
  // Reset button, after the value was changed, must leave the component showing
  // and sending what it started with.
  //
  {
    component: "DatePicker",
    name: "changed, then reset",
    props: { label: "Date", name: "date", defaultValue: ["2024-03-15"] },
    // Tab, not Enter, commits the typed date: Enter in Angular's input submits
    // the form (implicit submission), which zag's input in the other three
    // prevents. That is a difference of its own, not the reset's.
    steps: [
      { do: "fill", target: '[data-part="input"]', text: "04/01/2024" },
      { do: "press", key: "Tab" },
      { do: "reset" },
    ],
    expect: {
      entries: [["date", "03/15/2024"]],
      shows: [{ selector: '[data-part="input"]', value: "03/15/2024" }],
    },
  },
];
