import {
  part,
  staticScenarios,
  type BrowserScenario,
  type FormScenario,
  type Step,
} from "./scenario.js";
import { RESOURCE_PAGE_BROWSER_CASES, RESOURCE_PAGE_CASES } from "../fixtures/blockResourcePage.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * ResourcePage in the browser: every case as rendered, its two controls (the
 * views and the search), and its two panels, which exist only once mounted
 * and only while open.
 *
 * ── The panels ──────────────────────────────────────────────────────────────
 *
 * The edit panel is a modal Sheet (`.block-resource-page__sheet`) and the
 * delete panel an AlertDialog (`.block-resource-page__confirm`), both
 * portalled to the body. The block has no button that opens either: the
 * fixture's own does (`.parity-opener`, see "The opener" in
 * blockResourcePage.ts), and closing puts focus back on it. The block does
 * that itself (blocks-core's `returnBlockFocus`), since neither panel has a
 * trigger of its own, so every closing scenario ends on the opener.
 *
 * Saving does not close the sheet: the page closes it once its save has
 * worked, and the fixture's save does nothing. Confirming a delete does close
 * the dialog.
 *
 * Steps wait on focus before every keypress (zag listens for Escape a frame
 * after opening; see Dialog.ts), and on the panel being gone before a closed
 * page is compared (Sheet.ts).
 */
const sheet = ".block-resource-page__sheet";
const confirm = ".block-resource-page__confirm";
const opener = "#mount .parity-opener";
/** A panel's footer buttons: the one that closes it, then the one that acts. */
const footer = (panel: string, n: 1 | 2) => `${panel} .dialog__footer > button:nth-child(${n})`;

/** Tab values are each view's position: see blockResourcePage.ts. */
const tab = (value: string) => `${part("tabs", "trigger")}[data-value="${value}"]`;
/** The panel belonging to a tab, as in CollectionHeader.ts: its `hidden` is the last thing to settle. */
const panelOf = (value: string) =>
  `${part("tabs", "content")}[aria-labelledby$="trigger-${value}"]`;
const CLEAR = "button.input-affix__action";
const CONTROL = ".field__control";

const OPEN_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

/** A panel is open, has focus inside it, and has hidden the page behind it. */
const opened = (target: string): Step[] => [
  { do: "wait", target: `${target}[data-state="open"]` },
  { do: "awaitFocus", target },
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];

/**
 * A panel that is open from the start takes focus before anyone has touched
 * the page, and the libraries disagree on whether that focus shows a ring
 * (see CookieConsent.ts). Tabbing away and back puts focus where it was by
 * keyboard, which all four agree shows a ring.
 */
const KEYBOARD: Step[] = [
  { do: "press", key: "Tab" },
  { do: "press", key: "Shift+Tab" },
];

const open = (target: string): Step[] => [{ do: "click", target: opener }, ...opened(target)];
/** The panel is gone and focus is back on the button that opened it. */
const closed = (target: string): Step[] => [
  { do: "awaitHidden", target },
  { do: "awaitFocus", target: opener },
];

const VIEWS = propsOf(RESOURCE_PAGE_CASES, "views");
const EDIT = propsOf(RESOURCE_PAGE_BROWSER_CASES, "edit: opener");
const DELETE = propsOf(RESOURCE_PAGE_BROWSER_CASES, "delete: opener");

/** The panel a browser case opens from the start, if it opens one. */
const startsOpen = (props: Record<string, unknown>) =>
  props.defaultPanel === "edit" && props.edit
    ? sheet
    : props.defaultPanel === "delete" && props.remove
      ? confirm
      : null;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("ResourcePage", RESOURCE_PAGE_CASES),
  ...staticScenarios("ResourcePage", RESOURCE_PAGE_BROWSER_CASES).map((scenario) => {
    const panel = startsOpen(scenario.props ?? {});
    return panel
      ? { ...scenario, steps: [...opened(panel), ...KEYBOARD], regions: OPEN_REGIONS }
      : scenario;
  }),
  ...staticScenarios("ResourcePage", [
    { name: "rtl: everything", props: propsOf(RESOURCE_PAGE_CASES, "everything") },
    {
      name: "rtl: selection/actions",
      props: propsOf(RESOURCE_PAGE_CASES, "selection/actions"),
    },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "ResourcePage",
    name: "view clicked",
    props: VIEWS,
    steps: [
      { do: "click", target: tab("1") },
      { do: "wait", target: `${tab("1")}[data-selected]` },
      { do: "wait", target: `${panelOf("0")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "ResourcePage",
    name: "ArrowRight moves the views",
    props: VIEWS,
    steps: [
      { do: "click", target: tab("0") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${tab("1")}[data-selected]` },
      { do: "wait", target: `${panelOf("0")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "ResourcePage",
    name: "rtl: ArrowLeft moves the views forward",
    dir: "rtl",
    props: VIEWS,
    steps: [
      { do: "click", target: tab("0") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${tab("1")}[data-selected]` },
      { do: "wait", target: `${panelOf("0")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    /** A controlled view stays where the case holds it, whatever is clicked. */
    component: "ResourcePage",
    name: "controlled view holds",
    props: propsOf(RESOURCE_PAGE_CASES, "controlled view"),
    steps: [
      { do: "click", target: tab("0") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "wait", target: `${tab("2")}[data-selected]` },
    ],
    regions: ["#mount"],
  },
  {
    /** Clearing the search empties the box and puts focus back in it. */
    component: "ResourcePage",
    name: "search cleared",
    props: propsOf(RESOURCE_PAGE_CASES, "default query"),
    steps: [
      { do: "click", target: CLEAR },
      { do: "wait", target: `${CONTROL}:not(.field__control--affix-end)` },
      { do: "awaitFocus", target: CONTROL },
    ],
    regions: ["#mount"],
  },
  {
    component: "ResourcePage",
    name: "edit: opened by the page's button",
    props: EDIT,
    steps: open(sheet),
    regions: OPEN_REGIONS,
  },
  {
    component: "ResourcePage",
    name: "edit: Escape closes it, focus on the opener",
    props: EDIT,
    steps: [...open(sheet), { do: "press", key: "Escape" }, ...closed(sheet)],
    regions: ["#mount"],
    hidden: [sheet],
  },
  {
    component: "ResourcePage",
    name: "edit: its cancel button closes it, focus on the opener",
    props: EDIT,
    steps: [...open(sheet), { do: "click", target: footer(sheet, 1) }, ...closed(sheet)],
    regions: ["#mount"],
    hidden: [sheet],
  },
  {
    /** Saving is the page's to finish: the sheet stays, focus on its button. */
    component: "ResourcePage",
    name: "edit: saving leaves it open",
    props: EDIT,
    steps: [
      ...open(sheet),
      { do: "click", target: footer(sheet, 2) },
      { do: "awaitFocus", target: footer(sheet, 2) },
      { do: "wait", target: `${sheet}[data-state="open"]` },
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "ResourcePage",
    name: "delete: opened by the page's button",
    props: DELETE,
    steps: open(confirm),
    regions: OPEN_REGIONS,
  },
  {
    component: "ResourcePage",
    name: "delete: its cancel button closes it, focus on the opener",
    props: DELETE,
    steps: [...open(confirm), { do: "click", target: footer(confirm, 1) }, ...closed(confirm)],
    regions: ["#mount"],
    hidden: [confirm],
  },
  {
    component: "ResourcePage",
    name: "delete: confirming closes it, focus on the opener",
    props: DELETE,
    steps: [...open(confirm), { do: "click", target: footer(confirm, 2) }, ...closed(confirm)],
    regions: ["#mount"],
    hidden: [confirm],
  },
  {
    component: "ResourcePage",
    name: "delete: Escape closes it, focus on the opener",
    props: DELETE,
    steps: [...open(confirm), { do: "press", key: "Escape" }, ...closed(confirm)],
    regions: ["#mount"],
    hidden: [confirm],
  },
  {
    component: "ResourcePage",
    name: "rtl: edit open",
    dir: "rtl",
    props: EDIT,
    steps: open(sheet),
    regions: OPEN_REGIONS,
  },
];

export default scenarios;

const CLEAR_SELECTION = ".block-resource-page__clear";
const row = (id: string) => `#mount button[name="delete-${id}"]`;

/**
 * Where focus goes when what had it in the page goes away (#238): the bulk
 * bar's buttons once nothing is selected, and the button of a row the page
 * has just deleted. Either way it goes to the table, at what a Tab into it
 * reaches (here the first row's button), rather than to the page. The rows
 * are the fixture's (`rows`, see blockResourcePage.ts), and the selection
 * the case's, which a step clears as a page does once its clear button is
 * pressed. Run in the form wrapper for the forms spec's per-library check of
 * where focus ends up (`expect.focus`).
 */
export const forms: FormScenario[] = [
  {
    component: "ResourcePage",
    name: "selection cleared from its bar: focus on the table",
    props: {
      title: "Projects",
      selectedCount: 2,
      clearSelectionLabel: "Clear selection",
      rows: ["a", "b"],
      slots: { bulkActions: "Archive" },
    },
    steps: [
      { do: "focus", target: CLEAR_SELECTION },
      { do: "awaitFocus", target: CLEAR_SELECTION },
      { do: "press", key: "Enter" },
      { do: "setProps", props: { selectedCount: 0 } },
      { do: "awaitHidden", target: CLEAR_SELECTION },
    ],
    expect: { focus: "button[name=delete-a]" },
  },
  {
    component: "ResourcePage",
    name: "delete confirmed: the row goes, focus on the table",
    props: {
      title: "Projects",
      remove: propsOf(RESOURCE_PAGE_BROWSER_CASES, "delete: opener").remove,
      rows: ["a", "b"],
      slots: {},
    },
    steps: [
      { do: "click", target: row("a") },
      // As `opened`, but the form wrapper, not the mount, is what the dialog
      // hides behind it.
      { do: "wait", target: `${confirm}[data-state="open"]` },
      { do: "awaitFocus", target: confirm },
      { do: "click", target: footer(confirm, 2) },
      { do: "awaitHidden", target: confirm },
      { do: "awaitHidden", target: row("a") },
    ],
    expect: { focus: "button[name=delete-b]" },
  },
];
