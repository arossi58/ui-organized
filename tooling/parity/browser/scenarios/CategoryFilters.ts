import { CLICKED, part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { CATEGORY_FILTERS_CASES } from "../fixtures/blockCategoryFilters.js";

/**
 * CategoryFilters in the browser: its cases as rendered, the value it keeps
 * without a caller, where focus goes when a control it was on is removed, and
 * its Sheet, which is rendered only while open.
 *
 * ── Which half shows ────────────────────────────────────────────────────────
 *
 * A responsive block has its panel and its trigger in the markup at every
 * width, and CSS shows one of them by the block's own width. The harness's
 * page is wide, so in most cases the panel shows and the trigger does not.
 * The Sheet scenarios run on the "narrow" case, which the harness's
 * `parity-narrow` class holds under the step: there the trigger shows, and
 * the panel is in the markup but not painted, so those scenarios compare it
 * and never press anything in it.
 *
 * ── Focus ───────────────────────────────────────────────────────────────────
 *
 * Removing a chip removes the button that was pressed. The block puts focus
 * on the chip that took its place (the next one, or the one before the last),
 * and on the panel's title, which has `tabindex="-1"`, when no chip is left
 * or everything is cleared. Each scenario ends by waiting for that focus, so
 * a port that let it fall to the body would fail on where focus is.
 *
 * ── The ranges ──────────────────────────────────────────────────────────────
 *
 * A range is two library Range sliders, each stopping at the other. The keys
 * are the Range's own (see Range.ts): the scenarios cover what the block adds,
 * that the stop holds and that the chip follows.
 */
const PANEL = ".block-category-filters__panel";
const SHEET = ".block-category-filters__sheet";
const TRIGGER = ".block-category-filters__trigger";
const TITLE = ".block-category-filters__title";

const INLINE = propsOf(CATEGORY_FILTERS_CASES, "variant/inline");
const DEFAULT = propsOf(CATEGORY_FILTERS_CASES, "default");
const NARROW = propsOf(CATEGORY_FILTERS_CASES, "narrow");

/** Chip `n`'s remove button within `scope`, as plain CSS for `awaitFocus`. */
const chipRemove = (scope: string, n: number) =>
  `${scope} .block-category-filters__chip:nth-child(${n + 1}) .tag__remove`;
const chips = (scope: string, count: number) =>
  count === 0
    ? `${scope}:not(:has(.block-category-filters__chip))`
    : `${scope} .block-category-filters__active:has(> :nth-child(${count})):not(:has(> :nth-child(${count + 1})))`;
/** Option `n` of the group `id`, a label: clicking it ticks its control. */
const option = (scope: string, scopeName: "checkbox" | "radio-group", n: number) =>
  `${scope} ${part(scopeName, scopeName === "checkbox" ? "root" : "item")} >> nth=${n}`;
const thumbs = (scope: string) => `${scope} ${part("slider", "thumb")}`;

/** Open the Sheet from its trigger and wait until focus is inside it. */
const openSheet: Step[] = [
  { do: "click", target: TRIGGER },
  { do: "wait", target: `${SHEET}[data-state="open"]` },
  { do: "awaitFocus", target: SHEET },
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];

const OPEN_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

const scenarios: BrowserScenario[] = [
  ...staticScenarios("CategoryFilters", CATEGORY_FILTERS_CASES),
  {
    component: "CategoryFilters",
    name: "a box ticked: one more chip",
    props: INLINE,
    steps: [
      { do: "click", target: option(PANEL, "checkbox", 2) },
      { do: "wait", target: `${part("checkbox", "root")}${CLICKED} >> nth=0` },
      { do: "wait", target: chips(PANEL, 5) },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "a box unticked: its chip goes",
    props: INLINE,
    steps: [
      { do: "click", target: option(PANEL, "checkbox", 0) },
      { do: "wait", target: chips(PANEL, 3) },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    // One choice: the other radio takes the place of the first, chip and all.
    name: "the other radio chosen: still one chip for the group",
    props: INLINE,
    steps: [
      { do: "click", target: option(PANEL, "radio-group", 1) },
      { do: "wait", target: `${part("radio-group", "item")}${CLICKED}` },
      { do: "wait", target: chips(PANEL, 4) },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "a chip removed: focus on the one that took its place",
    props: INLINE,
    steps: [
      { do: "click", target: chipRemove(PANEL, 1) },
      { do: "wait", target: chips(PANEL, 3) },
      { do: "awaitFocus", target: chipRemove(PANEL, 1) },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "the last chip removed: focus on the one before it",
    props: INLINE,
    steps: [
      { do: "click", target: chipRemove(PANEL, 3) },
      { do: "wait", target: chips(PANEL, 3) },
      { do: "awaitFocus", target: chipRemove(PANEL, 2) },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "the only chip removed: focus on the title",
    props: propsOf(CATEGORY_FILTERS_CASES, "variant/inline, no clearLabel"),
    steps: [
      { do: "click", target: chipRemove(PANEL, 0) },
      { do: "wait", target: chips(PANEL, 1) },
      { do: "click", target: chipRemove(PANEL, 0) },
      { do: "wait", target: chips(PANEL, 0) },
      { do: "awaitFocus", target: `${PANEL} ${TITLE}` },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "cleared: no chips, no clear button, focus on the title",
    props: INLINE,
    steps: [
      { do: "click", target: `${PANEL} .block-category-filters__clear` },
      { do: "wait", target: chips(PANEL, 0) },
      { do: "awaitFocus", target: `${PANEL} ${TITLE}` },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    // From 10 to 60, in steps of 5: End would be 80, and stops at the high end.
    name: "range: the low end stops at the high one",
    props: INLINE,
    steps: [
      { do: "focus", target: `${thumbs(PANEL)} >> nth=0` },
      { do: "press", key: "End" },
      { do: "wait", target: `${thumbs(PANEL)}[aria-valuenow="60"] >> nth=1` },
      {
        do: "wait",
        target: `${PANEL} .block-category-filters__chip:nth-child(4):has-text("$60 – $60")`,
      },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    // Back to the whole range, which is no filter: its chip goes.
    name: "range: back to both bounds, its chip goes",
    props: INLINE,
    steps: [
      { do: "focus", target: `${thumbs(PANEL)} >> nth=0` },
      { do: "press", key: "Home" },
      { do: "wait", target: `${thumbs(PANEL)}[aria-valuenow="0"]` },
      { do: "focus", target: `${thumbs(PANEL)} >> nth=1` },
      { do: "press", key: "End" },
      { do: "wait", target: `${thumbs(PANEL)}[aria-valuenow="80"]` },
      { do: "wait", target: chips(PANEL, 3) },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "a group closed",
    props: INLINE,
    steps: [
      { do: "click", target: `${PANEL} ${part("accordion", "item-trigger")}` },
      {
        do: "wait",
        target: `${PANEL} ${part("accordion", "item-trigger")}[aria-expanded="false"]`,
      },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "sheet: open",
    props: NARROW,
    steps: openSheet,
    regions: OPEN_REGIONS,
  },
  {
    component: "CategoryFilters",
    // The Sheet and the panel behind it show the one value.
    name: "sheet: a box ticked",
    props: NARROW,
    steps: [
      ...openSheet,
      { do: "click", target: option(SHEET, "checkbox", 2) },
      { do: "wait", target: chips(SHEET, 5) },
      { do: "wait", target: chips(PANEL, 5) },
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "CategoryFilters",
    // Focus stays in the Sheet: on its own chip, not the panel's.
    name: "sheet: a chip removed, focus on the next in the sheet",
    props: NARROW,
    steps: [
      ...openSheet,
      { do: "click", target: chipRemove(SHEET, 0) },
      { do: "wait", target: chips(SHEET, 3) },
      { do: "awaitFocus", target: chipRemove(SHEET, 0) },
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "CategoryFilters",
    name: "sheet: cleared, focus on the sheet's title",
    props: NARROW,
    steps: [
      ...openSheet,
      { do: "click", target: `${SHEET} .block-category-filters__clear` },
      { do: "wait", target: chips(SHEET, 0) },
      { do: "awaitFocus", target: `${SHEET} ${TITLE}` },
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "CategoryFilters",
    name: "sheet: its apply button closes it, focus back on the trigger",
    props: NARROW,
    steps: [
      ...openSheet,
      { do: "click", target: `${SHEET} .block-category-filters__apply` },
      { do: "awaitFocus", target: TRIGGER },
      { do: "awaitHidden", target: SHEET },
    ],
    regions: ["#mount"],
    hidden: [SHEET],
  },
  {
    component: "CategoryFilters",
    name: "sheet: dismissed with Escape, focus back on the trigger",
    props: NARROW,
    steps: [
      ...openSheet,
      { do: "press", key: "Escape" },
      { do: "awaitFocus", target: TRIGGER },
      { do: "awaitHidden", target: SHEET },
    ],
    regions: ["#mount"],
    hidden: [SHEET],
  },
  // Right to left: the panel is at the other edge, and the Sheet comes from it.
  ...staticScenarios("CategoryFilters", [
    { name: "rtl: default", props: DEFAULT },
    { name: "rtl: variant/inline", props: INLINE },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "CategoryFilters",
    name: "rtl: sheet open",
    props: NARROW,
    dir: "rtl",
    steps: openSheet,
    regions: OPEN_REGIONS,
  },
  // Equal groups in new objects, as a refetch hands them over: each control
  // stays the element it was, and keeps focus (#269).
  {
    component: "CategoryFilters",
    name: "a checkbox kept through equal groups",
    props: INLINE,
    steps: [
      { do: "focus", target: `${PANEL} input[type="checkbox"] >> nth=0` },
      { do: "awaitFocus", target: `${PANEL} input[type="checkbox"]` },
      { do: "copyProps" },
    ],
    regions: ["#mount"],
  },
  {
    component: "CategoryFilters",
    name: "a radio kept through equal groups",
    props: INLINE,
    steps: [
      { do: "focus", target: `${PANEL} input[type="radio"] >> nth=0` },
      { do: "awaitFocus", target: `${PANEL} input[type="radio"]` },
      { do: "copyProps" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
