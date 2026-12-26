import { type BrowserScenario, type Step } from "./scenario.js";

/**
 * The data table, driven the way a keyboard and a pointer drive it.
 *
 * ── Why this file is the valuable half ──────────────────────────────────────
 *
 * The SSR case pins the markup: widths, alignments, `scope="row"`, `aria-sort`,
 * the `<colgroup>`. None of that is where a port goes wrong. What breaks in a
 * port is the *scheduling* — the roving cursor that has to follow focus without
 * taking it, the deferred filter pass that must not make a controlled input lag,
 * the virtualizer's spacer arithmetic — and none of it exists until something
 * has been clicked or typed in a real browser.
 *
 * React's answer to each of those is documented in `useDataTable.ts` and is
 * React-specific: `useDeferredValue`, `startTransition`, a two-frame retry for
 * PageDown into un-rendered rows. **No other framework here has any of them.**
 * So each port needs its own scheduling answer, and these scenarios are the only
 * thing that will say whether it got one right. Landing them before the ports —
 * against React alone — is what makes them a specification rather than a
 * post-hoc description of whatever the port happened to do.
 *
 * ── All four ────────────────────────────────────────────────────────────────
 *
 * Every scenario runs against all four libraries, with nothing skipped. That is
 * the whole point of the file: `notYetIn` carried it while the three ports were
 * written, and once the last one landed there was nothing left for it to carry.
 * The helper stays in `scenario.ts` for the next component that lands in React
 * first.
 */
const HEAD_CELL = ".data-table__head-cell";
const ROW = ".data-table__body .data-table__row";

/**
 * The checkbox internals, and the bulk-action confirmation dialog.
 *
 * `[data-scope="checkbox"]` is the older of the two: React and Vue disagree on
 * `data-focus-visible` after a *pointer* click, and React's answer is the worse
 * one — clicking a checkbox should not draw a focus ring. `Checkbox.css` selects
 * on that attribute, which rules out an `allow`.
 *
 * `[data-scope="dialog"]` is the selection bar's `AlertDialog`, which mounts as
 * soon as anything is selected and is never opened by these scenarios. It is
 * excluded for the reason `contract.ts` gives for doing the exclusion *before*
 * the ids are numbered: React portals it ahead of the menu surfaces and Angular's
 * CDK overlay container appends it behind them, so its six ids shift every later
 * placeholder by six and report identical markup as different. Where a framework
 * puts its overlay container is that framework's decision, not this design
 * system's contract — and the dialog's own markup is compared by `AlertDialog`'s
 * scenarios, where it is the subject rather than a bystander.
 */
const SELECTION_NOISE = '[data-scope="checkbox"], [data-scope="dialog"]';

/**
 * The portalled surfaces the toolbar puts on the page but never opens.
 *
 * The same list `src/cases/DataTable.tsx` excludes under SSR, for the same
 * reason one step further on: the four libraries disagree about *when* a closed
 * overlay is mounted, not about what it contains. Ark Angular's CDK overlay
 * renders the page-size `Select`'s popup eagerly and ahead of the menu surfaces;
 * Ark React mounts it only on open. Six ids appear on one side and not the
 * other, and since the numbering is positional every later placeholder shifts —
 * so two `data-controls` values that name the same element compare as different.
 *
 * Only for scenarios that open nothing. A scenario that opens a menu compares
 * that menu, which is the whole point of it being a browser scenario.
 */
const CLOSED_SURFACES = [
  '[data-scope="menu"][data-part="positioner"]',
  '[data-scope="popover"][data-part="positioner"]',
  '[data-scope="select"][data-part="positioner"]',
  '[data-scope="dialog"][data-part="positioner"]',
  '[data-scope="dialog"][data-part="backdrop"]',
].join(", ");
/**
 * The detail panel's dirty-guard `AlertDialog`, which mounts with the panel and
 * is never opened by these scenarios, and the backdrops.
 *
 * React portals every backdrop and positioner as its own child of `<body>`, and
 * the capture sorts those by part — so the guard's backdrop lands between the
 * sheet's backdrop and the sheet's positioner, and every id in the panel numbers
 * one ahead. Angular's CDK keeps both overlays in one container, each in its own
 * order. Identical markup, one placeholder apart: the story `SELECTION_NOISE`
 * tells. The backdrop's own markup is compared by the Sheet scenarios.
 */
const DETAIL_NOISE =
  '[data-scope="dialog"][data-part="backdrop"], .dialog__positioner:not(.sheet__positioner)';
const CELL = ".data-table [data-cell]";
/** The one cell in the grid that is a tab stop — the roving cursor. */
const CURSOR = `${CELL}[tabindex="0"]`;

/** The column settings drawer, and what opens it. */
const SETTINGS = ".data-table__settings";
const SETTINGS_ITEM = `${SETTINGS} .data-table__settings-item`;
const SETTINGS_GRIP = ".data-table__settings-grip";
const SETTINGS_PROPS = { hideableColumns: true, reorderable: true, resizable: true };
const openSettings: Step[] = [
  // By name: the Filter popover's and card mode's Sort sheet's triggers carry
  // `aria-haspopup="dialog"` and `aria-controls` too.
  { do: "click", target: '.data-table__toolbar button[aria-label="Columns"]' },
  { do: "wait", target: `${SETTINGS}:not([hidden])` },
  { do: "awaitFocus", target: `${SETTINGS_ITEM}[data-column-id="name"]` },
];

/** The whole table. Nothing here portals, so one region covers it. */
const REGIONS = ["#mount"];

const table = (
  name: string,
  props: Record<string, unknown>,
  steps: Step[] = [],
): BrowserScenario => ({
  component: "DataTable",
  name,
  props,
  steps,
  regions: REGIONS,
});

const scenarios: BrowserScenario[] = [
  // ── Measured states the server cannot reach ────────────────────────────────
  //
  // Each of these needs a viewport with a width, which is the whole reason they
  // are here rather than in the SSR case.
  table("default", {}),
  // Eight rows never reach the virtualizer, which starts past 50. The scenario
  // keeps its name; `rowCount` is what makes it mean it, and the wait on the
  // bottom spacer is what says a window was rendered rather than every row.
  table("virtualized", { rowCount: 200, virtual: true, maxHeight: 320 }, [
    { do: "wait", target: `${ROW} ~ .data-table__spacer` },
  ]),
  // Past the threshold with no cap: every row renders, plainly, in all four
  // (#282). Svelte threw here before #279, so this is also its regression test.
  {
    ...table("long but uncapped", { rowCount: 60 }),
    hidden: [".data-table__spacer"],
  },
  {
    component: "DataTable",
    // The window moves with the scroll offset, and the spacers with it.
    name: "virtualized and scrolled",
    props: { rowCount: 200, maxHeight: 320 },
    steps: [
      { do: "scroll", target: ".data-table__viewport", top: 3000 },
      { do: "wait", target: `${ROW}[data-index="70"]` },
      // Rows above the window gone, a spacer standing in for them.
      { do: "wait", target: ".data-table__body .data-table__spacer + .data-table__row" },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    /**
     * The row holding focus stays rendered while it is scrolled away (#285).
     *
     * Unmounting it would drop focus on the page, and the next key would go
     * nowhere. The kept row sits above a spacer that stands in for the rows
     * between it and the window, so nothing else moves.
     */
    name: "focus survives scrolling its row away",
    props: { rowCount: 200, maxHeight: 320, selection: "multiple" },
    steps: [
      { do: "focus", target: CURSOR },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `.data-table [data-cell="0:1"][tabindex="0"]` },
      { do: "scroll", target: ".data-table__viewport", top: 3000 },
      { do: "wait", target: `${ROW}[data-index="70"]` },
      // Row 0 kept, and the hole between it and the window filled.
      { do: "wait", target: `${ROW}[data-index="0"] + .data-table__spacer` },
      { do: "awaitFocus", target: `.data-table [data-cell="0:1"]` },
    ],
    regions: REGIONS,
    exclude: SELECTION_NOISE,
  },
  // Columns wider than any viewport, so the scroll controls appear because there
  // is genuinely somewhere to scroll to. Their being `hidden` in the `default`
  // case above is the other half of the assertion: a control that renders
  // permanently disabled is worse than one that shows when it is needed. They
  // are rendered either way, so they can animate in and out (toolbar.css); the
  // wait is on `:not([hidden])` because `wait` only asks for attached.
  {
    component: "DataTable",
    name: "horizontally overflowing",
    props: { columnSet: "wide", maxHeight: 320 },
    steps: [{ do: "wait", target: ".data-table__scroll-buttons:not([hidden])" }],
    regions: REGIONS,
  },

  // ── Sorting ───────────────────────────────────────────────────────────────
  {
    component: "DataTable",
    /**
     * Sorted by clicking, not by seeding.
     *
     * The SSR case already pins what a sorted header looks like. What this adds
     * is that the click reaches the engine at all, and that `aria-sort` and the
     * row order move together — a header that reports a sort nothing performed
     * is worse than a header that reports none.
     */
    name: "sorted by clicking a header",
    props: {},
    steps: [
      { do: "click", target: `${HEAD_CELL} button.data-table__sort-button` },
      { do: "wait", target: `${HEAD_CELL}[aria-sort="ascending"]` },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    name: "sort reversed by clicking twice",
    props: {},
    steps: [
      { do: "click", target: `${HEAD_CELL} button.data-table__sort-button` },
      { do: "wait", target: `${HEAD_CELL}[aria-sort="ascending"]` },
      { do: "click", target: `${HEAD_CELL} button.data-table__sort-button` },
      { do: "wait", target: `${HEAD_CELL}[aria-sort="descending"]` },
    ],
    regions: REGIONS,
  },

  // ── The roving cursor ─────────────────────────────────────────────────────
  //
  // The single most likely thing to break in a port, and the one the React
  // implementation has a comment about breaking once already: "follow focus" and
  // "take focus" are separate operations, and merging them yanks focus out of
  // every inline editor. Exactly one cell in the grid is a tab stop at a time.
  {
    component: "DataTable",
    /**
     * The cursor moves, and the cell it left gives up its tab stop.
     *
     * Waiting on a *specific* cell rather than on `CURSOR` is the point: a grid
     * that never moved the cursor still matches `[tabindex="0"]` somewhere and
     * would pass. `data-cell` is `row:column`, so this says the cursor is on the
     * second column of the first row and nowhere else.
     *
     * A grid where two cells both carry `tabindex="0"` still looks correct and
     * still answers the arrow keys — it just puts a second stop in the page's tab
     * order, which nobody notices until they tab through the page. The region
     * comparison catches that one, on every cell at once.
     */
    name: "arrow keys move the cursor",
    // `selection` rather than `{}`, and not incidentally: core's `interactive`
    // chrome flag is what turns the table into a `role="grid"` with a roving
    // cursor at all, and it is false until something in the table takes focus or
    // changes state. A table with nothing to operate stays a plain `table`,
    // which is both simpler and better announced — so there is no cursor to
    // move until selection, inline edit or row activation is on.
    props: { selection: "multiple" },
    steps: [
      { do: "focus", target: CURSOR },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `.data-table [data-cell="0:1"][tabindex="0"]` },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `.data-table [data-cell="1:1"][tabindex="0"]` },
    ],
    regions: REGIONS,
    exclude: SELECTION_NOISE,
  },
  {
    component: "DataTable",
    /**
     * The header is row `-1`, and the cursor reaches it.
     *
     * Worth its own scenario because the header is not part of the body's row
     * model — a port that built the cursor out of row indices alone gets every
     * body move right and stops dead at the top.
     */
    name: "the cursor reaches the header row",
    props: { selection: "multiple" },
    steps: [
      { do: "focus", target: CURSOR },
      { do: "press", key: "ArrowRight" },
      { do: "press", key: "ArrowUp" },
      { do: "wait", target: `.data-table [data-cell="-1:1"][tabindex="0"]` },
    ],
    regions: REGIONS,
    exclude: SELECTION_NOISE,
  },

  // ── Selection ─────────────────────────────────────────────────────────────
  //
  /**
   * Both selection scenarios drop the checkbox's own subtree, and the reason is
   * a real divergence rather than a convenience.
   *
   * After a **pointer** click, React's checkbox carries `data-focus-visible` and
   * Vue's does not — so React draws a focus ring where Vue draws none, and
   * `Checkbox.css` selects on `[data-focus-visible]`, which is what rules out an
   * `allow`. What is known about it:
   *
   *  - It is not the port's markup: every other attribute on every element in
   *    these captures is identical, `data-focus` and `data-hover` included.
   *  - It is not pointer-modality ordering: clicking a body cell first, which
   *    establishes pointer modality beyond doubt, changes nothing.
   *  - It is not this package's `SelectCell` wrapper: the *header* checkbox has
   *    no such wrapper and diverges identically.
   *  - It does not reproduce on a standalone `Checkbox` that is clicked — see
   *    `Checkbox.ts`, where React, Svelte and Vue all agree.
   *
   * What is left is event ordering: React delegates its handlers at the root, so
   * the cell's `focus` handler runs at a different point relative to zag's own
   * focus tracking than Vue's directly-attached one does, and zag reaches a
   * different conclusion about the modality. React's answer is the *worse* one —
   * a mouse click on a checkbox should not draw a focus ring.
   *
   * Excluded rather than skipped so these scenarios still assert what they are
   * named for: the row gains `data-selected`, its class changes, and the
   * selection bar appears. Tracked in RELEASE-6.md; delete the exclusion when it
   * is resolved.
   */
  {
    component: "DataTable",
    name: "a row selected by its checkbox",
    props: { selection: "multiple" },
    steps: [
      { do: "click", target: `${ROW} .data-table__select-hit label.checkbox` },
      { do: "wait", target: `${ROW}[data-selected]` },
    ],
    regions: REGIONS,
    exclude: SELECTION_NOISE,
  },
  {
    component: "DataTable",
    /**
     * The header checkbox, which is the one with three states rather than two.
     * Selecting every row on the page has to leave it checked rather than
     * indeterminate, and the selection bar has to appear — it renders only while
     * something is selected, so its absence is the rest of the assertion.
     */
    name: "every row selected from the header",
    props: { selection: "multiple" },
    steps: [
      { do: "click", target: "thead .data-table__select-hit label.checkbox" },
      { do: "wait", target: ".data-table__selection-bar" },
    ],
    regions: REGIONS,
    exclude: SELECTION_NOISE,
  },

  // ── Search and pagination ─────────────────────────────────────────────────
  {
    component: "DataTable",
    /**
     * Typing is where React's deferred-value split lives, and where a port is
     * most likely to reach for its own framework's transition primitive and get
     * a laggy input or a dropped keystroke. `useDataTable.ts` records that
     * dispatching inside a transition made typing "vinny" land as "y".
     *
     * The step list cannot type — the harness drives clicks and keys — so this
     * presses into the search box, which is enough to prove the box is wired and
     * takes focus. The character-level assertion belongs to each package's own
     * tests, and the note is here so a port knows to write one.
     */
    name: "the search box takes focus",
    props: { searchable: true },
    steps: [
      { do: "click", target: '.data-table__toolbar input[type="search"]' },
      { do: "awaitFocus", target: '.data-table__toolbar input[type="search"]' },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    name: "paged forward",
    props: { paginated: true, pageSize: 3 },
    steps: [
      { do: "click", target: '.data-table__pagination button[aria-label="Next page"]' },
      // Waiting on the *outcome*, not on the table element, which was already
      // there. Each library flushes on its own schedule — React synchronously
      // around the click, Svelte on a microtask — so a wait that is already
      // satisfied captures whichever of them had not caught up yet.
      { do: "wait", target: '.pagination__page[aria-label="Go to page 2"][aria-current="page"]' },
    ],
    regions: REGIONS,
    exclude: CLOSED_SURFACES,
  },

  // ── Pinned columns ────────────────────────────────────────────────────────
  //
  // The sticky offsets are computed from `column.getStart()`, so they exist in
  // the SSR output — but whether the pinned cell actually paints over the one
  // scrolling under it is a stacking question, and only a browser has one.
  table("pinned column", { columnSet: "pinned", maxHeight: 320 }),
  // Pinned *and* overflowing, which is the only arrangement where pinning does
  // anything at all: a sticky column in a table that fits has nothing to stick
  // against, and the case above pins the markup rather than the behaviour.
  {
    component: "DataTable",
    name: "pinned column while overflowing",
    props: { columnSet: "pinned-wide", maxHeight: 320 },
    steps: [{ do: "wait", target: ".data-table__cell--sticky" }],
    regions: REGIONS,
  },

  // ── The column settings drawer ────────────────────────────────────────────
  //
  // A table-owned panel, not a design-system overlay: nothing portals, so it is
  // compared inside `#mount` with the rest of the table. Every library hides it
  // with `hidden` and lets settings.css animate it, so there is no presence
  // lifecycle to disagree about — what can disagree is the list, which rows get
  // a grip and width controls, and where focus goes.
  {
    component: "DataTable",
    name: "the column settings drawer opened",
    props: SETTINGS_PROPS,
    steps: openSettings,
    regions: REGIONS,
  },
  {
    component: "DataTable",
    /**
     * Up and Down on a grip, the drag's keyboard twin. The wait is on the row
     * order *and* on focus having followed the row: moving a focused element
     * re-renders it, and each library puts focus back on its own schedule.
     */
    name: "a column moved down from its grip",
    props: SETTINGS_PROPS,
    steps: [
      ...openSettings,
      { do: "focus", target: `${SETTINGS_ITEM}[data-column-id="email"] ${SETTINGS_GRIP}` },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${SETTINGS_ITEM}[data-column-id="email"]:nth-child(3)` },
      { do: "awaitFocus", target: `${SETTINGS_ITEM}[data-column-id="email"] ${SETTINGS_GRIP}` },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    // The pointer drag, which is table-core's in all four — this checks each
    // adapter hands it the grip, the list and a drop that commits.
    name: "a column dragged down by its grip",
    props: SETTINGS_PROPS,
    steps: [
      ...openSettings,
      { do: "drag", target: `${SETTINGS_ITEM}[data-column-id="email"] ${SETTINGS_GRIP}`, dy: 120 },
      { do: "wait", target: `${SETTINGS_ITEM}[data-column-id="email"]:not(:nth-child(2))` },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    name: "a column widened from the drawer",
    props: SETTINGS_PROPS,
    steps: [
      ...openSettings,
      { do: "click", target: `${SETTINGS} button[aria-label="Make Email wider"]` },
      { do: "wait", target: `${SETTINGS} [role="status"]:has-text("Email, 244 pixels wide")` },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    /**
     * A width typed into the field and committed with Enter. Key by key, not a
     * fill: the field commits on Enter or change only, and each library keeps
     * the half-typed text its own way (a draft in React, the DOM elsewhere).
     */
    name: "a column width typed into the drawer",
    props: SETTINGS_PROPS,
    steps: [
      ...openSettings,
      { do: "focus", target: `${SETTINGS} input[aria-label="Email width in pixels"]` },
      { do: "press", key: "End" },
      { do: "press", key: "Backspace" },
      { do: "press", key: "Backspace" },
      { do: "press", key: "Backspace" },
      { do: "press", key: "3" },
      { do: "press", key: "0" },
      { do: "press", key: "0" },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${SETTINGS} [role="status"]:has-text("Email, 300 pixels wide")` },
    ],
    regions: REGIONS,
  },
  {
    component: "DataTable",
    /** A move and a width, then Reset: the list, the grid and the drawer all back. */
    name: "the drawer reset after a move and a width",
    props: SETTINGS_PROPS,
    steps: [
      ...openSettings,
      { do: "focus", target: `${SETTINGS_ITEM}[data-column-id="email"] ${SETTINGS_GRIP}` },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${SETTINGS_ITEM}[data-column-id="email"]:nth-child(3)` },
      { do: "click", target: `${SETTINGS} button[aria-label="Make Email wider"]` },
      { do: "wait", target: `${SETTINGS} [role="status"]:has-text("Email, 244 pixels wide")` },
      { do: "click", target: `${SETTINGS} .data-table__settings-footer button:has-text("Reset")` },
      { do: "wait", target: `${SETTINGS} [role="status"]:has-text("Columns reset to their defaults")` },
      { do: "wait", target: `${SETTINGS_ITEM}[data-column-id="email"]:nth-child(2)` },
    ],
    regions: REGIONS,
  },
  // No card-mode scenario yet: Angular's card-mode toolbar renders three empty
  // wrapper <div>s around its popover triggers that the other three do not, with
  // or without the drawer — a divergence older than it. The drawer's card-mode
  // rule (visibility only) is pinned by each package's unit tests meanwhile.

  // ── Row detail ────────────────────────────────────────────────────────────
  //
  // Angular shipped `detail` for a release with nothing that rendered it: rows
  // turned clickable and opened a panel nobody could see. Every scenario above
  // passes for a table like that, because none of them opens a row.
  {
    component: "DataTable",
    name: "a row opened into its detail panel",
    props: { detail: true },
    steps: [
      { do: "click", target: '.data-table [data-cell="0:1"]' },
      { do: "wait", target: '.data-table__detail[data-state="open"]' },
      { do: "awaitFocus", target: ".data-table__detail" },
    ],
    regions: [".data-table__detail", "#mount"],
    exclude: DETAIL_NOISE,
  },
  {
    component: "DataTable",
    // The pager is core's, and the position and title have to follow it.
    name: "the detail panel stepped to the next row",
    props: { detail: true },
    steps: [
      { do: "click", target: '.data-table [data-cell="0:1"]' },
      { do: "wait", target: '.data-table__detail[data-state="open"]' },
      { do: "awaitFocus", target: ".data-table__detail" },
      { do: "click", target: '.data-table__detail [aria-label="Next row"]' },
      { do: "wait", target: '.data-table__detail-position:has-text("2 of 8")' },
    ],
    regions: [".data-table__detail"],
    exclude: DETAIL_NOISE,
  },
  {
    component: "DataTable",
    /**
     * A row's own controls are theirs, not the row's (#281).
     *
     * With `detail` on, a click on the row opens its panel, and Svelte, Vue and
     * Angular opened it for a click on the row's checkbox or actions button
     * too: the sheet came up over whatever the control had just done. Each
     * later click is the assertion. The sheet is modal, so had it opened, its
     * backdrop would cover the table and the next click could not land.
     * Playwright waits two frames for a target to hold still before it clicks,
     * which is time enough for any of the four to have opened it.
     */
    name: "a row's controls leave its details closed",
    props: { detail: true, selection: "multiple", rowActions: true },
    steps: [
      { do: "click", target: `${ROW}:nth-child(1) .data-table__select-hit label.checkbox` },
      { do: "wait", target: `${ROW}:nth-child(1)[data-selected]` },
      { do: "click", target: `${ROW}:nth-child(2) button[aria-label="Row actions"]` },
      { do: "wait", target: '[data-scope="menu"][data-part="content"][data-state="open"]' },
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: '[data-scope="menu"][data-part="content"]' },
      { do: "click", target: `${ROW}:nth-child(3) .data-table__select-hit label.checkbox` },
      { do: "wait", target: `${ROW}:nth-child(3)[data-selected]` },
    ],
    hidden: [".data-table__detail"],
    // The selection bar rather than the whole table: it says two rows ended up
    // selected, which is what the clicks were for. The whole table would also
    // compare the actions column, where Angular renders its own wrapper
    // elements around the header and each menu, a divergence older than this.
    regions: [".data-table__selection-bar"],
    exclude: SELECTION_NOISE,
  },
];

export default scenarios;
