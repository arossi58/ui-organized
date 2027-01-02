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
/** A day in its own month's table, not the copy filling a neighbour's week. */
const own = (iso: string) =>
  `${p("table-cell-trigger")}[data-value="${iso}"]:not([data-outside-range])`;

/** The example in #312: a range in March, bounds that end in April. */
const TWO_MONTHS = {
  label: "Stay",
  selectionMode: "range",
  numOfMonths: 2,
  defaultValue: ["2026-03-10", "2026-03-13"],
  min: "2026-03-05",
  max: "2026-04-20",
};
const SEVERAL = ["2026-03-14", "2026-03-20"];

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
 *
 * The tables are compared by the wrapper that holds them, one per month on
 * show (`numOfMonths`, #312): a region is its selector's first match, so
 * `table` alone would compare the first month and never the second.
 */
const POPUP = [
  ".date-picker__months",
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
  /**
   * Two months, side by side (#312). Ark counted the second as on show while
   * the component drew one table, so a range could never reach April's days.
   * The issue's own example: with `min` and `max` in the two months, both nav
   * buttons are disabled, and each table is named after its own month.
   */
  {
    component: "DatePicker",
    name: "two months: range open",
    props: TWO_MONTHS,
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
    ],
    regions: [...POPUP, "#mount"],
    stylesheets: ["DatePicker/DatePicker.css"],
  },
  /**
   * The issue's complaint itself: a range begun in March, ended on 2 April,
   * and reopened to show the range across both tables. Each day is clicked in
   * its own month's table: 2 April also fills March's last week, outside its
   * range and so never pickable there.
   */
  {
    component: "DatePicker",
    name: "two months: a range to 2 April picked, then reopened",
    props: TWO_MONTHS,
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
      { do: "wait", target: `${p("range-text")}:text-is("March 2026 - April 2026")` },
      { do: "click", target: own("2026-03-20") },
      { do: "wait", target: `${own("2026-03-20")}[data-selected]` },
      { do: "click", target: own("2026-04-02") },
      { do: "wait", target: `${p("trigger")}[data-state="closed"]` },
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${own("2026-04-02")}[data-in-range]` },
    ],
    regions: [...POPUP, "#mount"],
    stylesheets: ["DatePicker/DatePicker.css"],
  },
  /**
   * The arrows cross from one month's table into the next, and back, without
   * paging: only April's own 1 April takes focus, not the copy in March's
   * last week. Then End and Home go to the last and first day on show, and
   * PageDown moves a month, which pages, since May is not on show.
   */
  {
    component: "DatePicker",
    name: "two months: focus crosses between them",
    props: { label: "Date", numOfMonths: 2, defaultValue: ["2026-03-31"] },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "awaitFocus", target: own("2026-03-31") },
      { do: "press", key: "ArrowRight" },
      { do: "awaitFocus", target: own("2026-04-01") },
      { do: "press", key: "ArrowUp" },
      { do: "awaitFocus", target: own("2026-03-25") },
      { do: "press", key: "End" },
      { do: "awaitFocus", target: own("2026-04-30") },
      { do: "press", key: "PageDown" },
      { do: "wait", target: `${p("range-text")}:text-is("May 2026 - June 2026")` },
    ],
    regions: POPUP,
  },
  /**
   * Multiple mode's field (#313): each date a tag, where the field had shown
   * the first alone. The trigger is the field, under the tags, and holds the
   * dates as text for its accessible name.
   */
  {
    component: "DatePicker",
    name: "multiple: dates as tags",
    props: { label: "Dates", selectionMode: "multiple", defaultValue: SEVERAL },
    steps: [],
    regions: ["#mount"],
    stylesheets: ["DatePicker/DatePicker.css"],
  },
  {
    component: "DatePicker",
    name: "multiple: no dates",
    props: { label: "Dates", selectionMode: "multiple" },
    steps: [],
    regions: ["#mount"],
  },
  {
    component: "DatePicker",
    name: "multiple: read-only, no remove buttons",
    props: { label: "Dates", selectionMode: "multiple", defaultValue: SEVERAL, readOnly: true },
    steps: [],
    regions: ["#mount"],
  },
  /**
   * The box's error border reads the control's `data-invalid`, which zag puts
   * on the label too. Angular marked neither until this scenario compared them.
   */
  {
    component: "DatePicker",
    name: "multiple: invalid",
    props: {
      label: "Dates",
      selectionMode: "multiple",
      defaultValue: SEVERAL,
      error: "Pick fewer dates",
    },
    steps: [],
    regions: ["#mount"],
  },
  {
    component: "DatePicker",
    name: "multiple: a tag removed",
    props: { label: "Dates", selectionMode: "multiple", defaultValue: SEVERAL },
    steps: [
      { do: "click", target: '[aria-label="Remove 03/14/2026"]' },
      { do: "wait", target: `.date-picker__value:text-is("03/20/2026")` },
    ],
    regions: ["#mount"],
  },
  /**
   * Picked from the calendar, the field gains a tag. Opened from the field
   * itself, which is the trigger.
   */
  {
    component: "DatePicker",
    name: "multiple: a day picked from the field",
    props: { label: "Dates", selectionMode: "multiple", defaultValue: SEVERAL },
    steps: [
      { do: "click", target: ".date-picker__field" },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
      { do: "click", target: own("2026-03-27") },
      { do: "wait", target: `${own("2026-03-27")}[data-selected]` },
    ],
    regions: [...POPUP, "#mount"],
  },
  ...weekStarts(),
];

/**
 * The week starts on the locale's first day (#397): Angular's always started
 * on Sunday. The cells' `data-weekend` is compared too, Friday and Saturday in
 * Egypt, Friday in Iran.
 *
 * fa-IR compares the week alone: the month names around it are Calendar's
 * (#399), not the week's.
 */
function weekStarts(): BrowserScenario[] {
  const week = [p("table-head"), p("table-body"), "#mount"];
  return [
    ["de-DE", [...POPUP, "#mount"]],
    ["en-GB", [...POPUP, "#mount"]],
    ["ar-EG", [...POPUP, "#mount"]],
    ["fa-IR", week],
  ].map(([locale, regions]) => ({
    component: "DatePicker",
    name: `week start: ${locale as string}`,
    props: { label: "Date", locale, defaultValue: ["2026-04-03"] },
    steps: [
      { do: "click", target: p("trigger") },
      { do: "wait", target: `${p("content")}[data-state="open"]` },
    ],
    regions: regions as string[],
  }));
}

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
  // Multiple mode's field (#313) sends what it shows, every date in one entry,
  // as a TagsInput joins its tags; a required, empty one is reported, and the
  // browser's focus passes on to the field.
  {
    component: "DatePicker",
    name: "several dates, as text",
    props: {
      name: "when",
      label: "Dates",
      locale: "en-US",
      selectionMode: "multiple",
      defaultValue: ["2026-03-14", "2026-03-20"],
    },
    steps: [],
    expect: {
      entries: [["when", "03/14/2026, 03/20/2026"]],
      shows: [
        { selector: ".date-picker__tags > [data-tag]", count: 2 },
        { selector: ".date-picker__tags > [data-tag]", text: "03/14/2026" },
        { selector: ".date-picker__value", text: "03/14/2026, 03/20/2026" },
      ],
    },
  },
  {
    component: "DatePicker",
    name: "multiple, required and empty, submitted",
    props: {
      name: "when",
      label: "Dates",
      locale: "en-US",
      selectionMode: "multiple",
      required: true,
    },
    steps: [{ do: "submit" }],
    expect: {
      entries: [["when", ""]],
      valid: false,
      submitted: 0,
      reportable: true,
      focus: "button[data-part=trigger]",
    },
  },
  {
    component: "DatePicker",
    name: "multiple: a tag removed, then reset",
    props: {
      name: "when",
      label: "Dates",
      locale: "en-US",
      selectionMode: "multiple",
      defaultValue: ["2026-03-14", "2026-03-20"],
    },
    steps: [{ do: "click", target: '[aria-label="Remove 03/14/2026"]' }, { do: "reset" }],
    expect: {
      entries: [["when", "03/14/2026, 03/20/2026"]],
      shows: [
        { selector: ".date-picker__tags > [data-tag]", count: 2 },
        { selector: ".date-picker__tags > [data-tag]", text: "03/14/2026" },
        { selector: ".date-picker__value", text: "03/14/2026, 03/20/2026" },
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
  ...typedDates(),
];

/**
 * A date typed, then Tab (#392, #398). Angular read the text with
 * `new Date()`, month first and ISO as UTC; the other three saved 9999-01-01
 * for ISO and written months, and read no Arabic or Persian digits. `fill`
 * gives the field its text at once, as a paste does.
 */
function typedDates(): FormScenario[] {
  const typed = (locale: string, text: string, saved: string, shown: string): FormScenario => ({
    component: "DatePicker",
    name: `typed in ${locale}: ${text}`,
    props: { name: "when", label: "Date", locale, formValue: "data", defaultValue: ["2026-03-14"] },
    steps: [
      { do: "fill", target: '[data-part="input"]', text },
      { do: "press", key: "Tab" },
    ],
    expect: {
      entries: [["when", saved]],
      shows: [{ selector: '[data-part="input"]', value: shown }],
    },
  });
  return [
    typed("en-US", "04/03/2026", "2026-04-03", "04/03/2026"),
    typed("en-US", "2026-04-03", "2026-04-03", "04/03/2026"),
    typed("en-US", "April 3, 2026", "2026-04-03", "04/03/2026"),
    // No 45th day: the date it had stays.
    typed("en-US", "13/45/2026", "2026-03-14", "03/14/2026"),
    typed("en-GB", "03/04/2026", "2026-04-03", "03/04/2026"),
    typed("en-GB", "21/05/2026", "2026-05-21", "21/05/2026"),
    typed("fr-FR", "03/04/2026", "2026-04-03", "03/04/2026"),
    typed("de-DE", "03.04.2026", "2026-04-03", "03.04.2026"),
    typed("ar-EG", "٠٣\u200f/٠٤\u200f/٢٠٢٦", "2026-04-03", "٠٣\u200f/٠٤\u200f/٢٠٢٦"),
    // Gregorian in Persian digits.
    typed("fa-IR", "۲۰۲۶/۰۴/۰۳", "2026-04-03", "۲۰۲۶/۰۴/۰۳"),
  ];
}
