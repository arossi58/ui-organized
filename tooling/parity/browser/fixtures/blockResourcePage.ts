/**
 * The cases ResourcePage is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title` and `description` are text
 * props in the ports, so React's `titleText` (the title's text when the title
 * is a node) has no port and is not in these cases. Callbacks are not in
 * these cases either: every framework spells them its own way, so the ports'
 * unit tests cover what `onViewChange`, `onQueryChange`, `onBulkClear`,
 * `onPanelChange`, the edit's submit and the delete's confirm are sent.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. ResourcePage has nine:
 *    `actions`, `toolbar`, `table` (in every case: React requires it),
 *    `footer`, `bulkActions`, `loading`, `empty`, `error`, and `editContent`.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots` passes nothing: the block's "is there a
 *    toolbar?" has to get the same answer in every framework.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * `editContent` is the one name that is not a React prop: React takes the
 * sheet's body as `edit.content`, inside the `edit` object, and a port takes
 * it as a slot of its own. A case's `edit` and `remove` are the objects'
 * text and flags alone (`ResourcePageCaseEdit`, `ResourcePageCaseRemove`);
 * React's builder puts the slot in as `edit.content` and adds the two
 * callbacks, which do nothing.
 *
 * ── The opener ──────────────────────────────────────────────────────────────
 *
 * The block owns no button that opens a panel: the page's own row buttons do,
 * by setting `panel`. So a case that opens a panel by a click names it in
 * `opener`, which is the fixture's to read, never a prop the block is given.
 * With `opener: "edit"` or `"delete"` the fixture:
 *
 *  - holds `panel` itself, starting at "none", passes it to the block
 *    (controlled) and writes back whatever the block's panel change sends;
 *  - passes, as the block's `actions`, exactly
 *    `<button type="button" class="parity-opener">Open</button>`, whose click
 *    sets `panel` to the opener's value. A case with `opener` has no `actions`
 *    in its `slots`.
 *
 * Closing puts focus back on that button, and the block does it (blocks-core's
 * `returnBlockFocus`), not the Sheet or the AlertDialog: neither has a
 * trigger of its own here.
 *
 * ── The rows ────────────────────────────────────────────────────────────────
 *
 * `rows` is a list of row ids, the fixture's to read like `opener`, for the
 * cases where what had focus goes away. With it the fixture:
 *
 *  - holds `panel` as `opener` does, and keeps the rows in state, starting
 *    from `rows`;
 *  - passes, as the block's `table` (in place of `slots.table`), exactly
 *    `<div class="parity-rows">` holding, for each row in order,
 *    `<button type="button" class="parity-row" name="delete-<id>">Delete <id></button>`,
 *    whose click remembers the row and sets `panel` to "delete";
 *  - answers the delete's confirm by taking the remembered row out, as a
 *    page that has deleted it does.
 *
 * `selectedCount` stays the case's, for a scenario to change (`setProps`).
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The views are the library Tabs (underline, the default size) in PageHeader's
 * tabs slot, inside `div.block-resource-page__views[role=group]` named by
 * `viewsLabel` (default "Views") through `aria-label`. A tab's value is its
 * position ("0", "1", …): blocks-core's `resourceViewTabValue` and
 * `resourceViewTabId`. Every tab's panel is empty, and the stylesheet hides
 * the panels. A view's count is in the tab's label, after the text.
 *
 * The panels render nothing on a server and nothing while closed: a case with
 * `defaultPanel` renders the page alone until it has mounted. The browser
 * scenarios wait for the panel.
 */
import type {
  BlockPadding,
  BlockResourcePageState,
  BlockResourcePanel,
  BlockResourceViewData,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** `edit` without its body (the `editContent` slot) and its callback. */
export type ResourcePageCaseEdit = {
  title: string;
  description?: string;
  submitLabel: string;
  cancelLabel: string;
  submitting?: boolean;
};

/** `remove` without its callback. */
export type ResourcePageCaseRemove = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  confirming?: boolean;
};

/**
 * Slots: `actions`, `toolbar`, `table` (in every case), `footer`,
 * `bulkActions`, `loading`, `empty`, `error`, `editContent`.
 */
export type ResourcePageCaseProps = {
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  views?: BlockResourceViewData[];
  view?: string;
  defaultView?: string;
  viewsLabel?: string;
  search?: { label?: string; placeholder?: string };
  query?: string;
  defaultQuery?: string;
  tableLabel?: string;
  selectedCount?: number;
  selectedLabel?: string;
  clearSelectionLabel?: string;
  state?: BlockResourcePageState;
  panel?: BlockResourcePanel;
  defaultPanel?: BlockResourcePanel;
  edit?: ResourcePageCaseEdit;
  remove?: ResourcePageCaseRemove;
  padding?: BlockPadding;
  width?: BlockWidth;
  tone?: BlockTone;
  /** The fixture's to read. See "The opener" above. */
  opener?: "edit" | "delete";
  /** The fixture's to read. See "The rows" above. */
  rows?: string[];
  slots: ParitySlots;
};

export const RESOURCE_VIEWS: BlockResourceViewData[] = [
  { id: "all", label: "All", count: 5 },
  { id: "unpaid", label: "Unpaid", count: 2 },
  // No count, and an id with a space in it: tabs go by position.
  { id: "sent back", label: "Sent back" },
];

const TABLE = { table: "Table" };
const HEADING = {
  title: "Projects",
  description: "Everything the team is working on.",
};
const VIEWS = { views: RESOURCE_VIEWS };
const SEARCH = { search: { label: "Search projects", placeholder: "Name or owner" } };

const EDIT: ResourcePageCaseEdit = {
  title: "Edit project",
  description: "Changes save when you press Save.",
  submitLabel: "Save changes",
  cancelLabel: "Cancel",
};

const REMOVE: ResourcePageCaseRemove = {
  title: "Delete this project?",
  description: "Its tasks go with it. This can't be undone.",
  confirmLabel: "Delete project",
  cancelLabel: "Keep project",
};

const EDIT_SLOTS = { ...TABLE, editContent: "Fields" };

export const RESOURCE_PAGE_CASES: BlockCase<ResourcePageCaseProps>[] = [
  // A title and a table: no views, no toolbar row, no bar, no footer.
  { name: "default", props: { title: "Projects", slots: TABLE } },
  { name: "heading", props: { ...HEADING, slots: { ...TABLE, actions: "New project" } } },
  { name: "headingLevel/2", props: { title: "Projects", headingLevel: 2, slots: TABLE } },
  { name: "views", props: { ...HEADING, ...VIEWS, slots: TABLE } },
  { name: "views label", props: { ...HEADING, ...VIEWS, viewsLabel: "Saved views", slots: TABLE } },
  { name: "default view", props: { ...HEADING, ...VIEWS, defaultView: "unpaid", slots: TABLE } },
  { name: "controlled view", props: { ...HEADING, ...VIEWS, view: "sent back", slots: TABLE } },
  // An id the views don't list shows the first.
  { name: "unknown view", props: { ...HEADING, ...VIEWS, view: "gone", slots: TABLE } },
  // The search is named "Search" when it isn't given a label.
  { name: "search", props: { title: "Projects", search: {}, slots: TABLE } },
  { name: "search, label and placeholder", props: { title: "Projects", ...SEARCH, slots: TABLE } },
  // A value shows SearchInput's clear button.
  {
    name: "default query",
    props: { title: "Projects", search: {}, defaultQuery: "launch", slots: TABLE },
  },
  {
    name: "controlled query",
    props: { title: "Projects", search: {}, query: "launch", slots: TABLE },
  },
  // Tools without a search: the toolbar row holds them alone.
  { name: "toolbar", props: { title: "Projects", slots: { ...TABLE, toolbar: "Filters" } } },
  {
    name: "search and toolbar",
    props: { title: "Projects", ...SEARCH, slots: { ...TABLE, toolbar: "Filters" } },
  },
  { name: "footer", props: { title: "Projects", slots: { ...TABLE, footer: "Pagination" } } },
  { name: "table label", props: { ...HEADING, tableLabel: "Project list", slots: TABLE } },
  // A count of 0: the bar is there for its live region, and empty.
  { name: "selection/none", props: { title: "Projects", selectedCount: 0, slots: TABLE } },
  // A count without actions: the words alone, no clear button.
  { name: "selection/count", props: { title: "Projects", selectedCount: 3, slots: TABLE } },
  {
    name: "selection/actions",
    props: {
      title: "Projects",
      selectedCount: 3,
      clearSelectionLabel: "Clear selection",
      slots: { ...TABLE, bulkActions: "Archive" },
    },
  },
  {
    name: "selection/label",
    props: {
      title: "Projects",
      selectedCount: 12,
      selectedLabel: "{count} projects selected",
      clearSelectionLabel: "Clear",
      slots: { ...TABLE, bulkActions: "Archive" },
    },
  },
  // The actions are given but nothing is selected: no actions, no clear button.
  {
    name: "selection/actions, none selected",
    props: {
      title: "Projects",
      selectedCount: 0,
      clearSelectionLabel: "Clear selection",
      slots: { ...TABLE, bulkActions: "Archive" },
    },
  },
  {
    name: "state/loading",
    props: { title: "Projects", state: "loading", slots: { ...TABLE, loading: "Loading rows" } },
  },
  {
    name: "state/empty",
    props: { title: "Projects", state: "empty", slots: { ...TABLE, empty: "No projects yet" } },
  },
  {
    name: "state/error",
    props: { title: "Projects", state: "error", slots: { ...TABLE, error: "Couldn't load" } },
  },
  // A state with no slot for it leaves the table, still busy while loading.
  { name: "state/loading, no slot", props: { title: "Projects", state: "loading", slots: TABLE } },
  { name: "state/empty, no slot", props: { title: "Projects", state: "empty", slots: TABLE } },
  // The slots are given but the page is ready: the table shows.
  {
    name: "state/ready, slots given",
    props: {
      title: "Projects",
      slots: {
        ...TABLE,
        loading: "Loading rows",
        empty: "No projects yet",
        error: "Couldn't load",
      },
    },
  },
  // A page of its own, outside an app's shell.
  { name: "padding and width", props: { ...HEADING, padding: "md", width: "lg", slots: TABLE } },
  // Closed panels are nothing at all.
  {
    name: "panels closed",
    props: { title: "Projects", edit: EDIT, remove: REMOVE, slots: EDIT_SLOTS },
  },
  {
    name: "everything",
    props: {
      ...HEADING,
      ...VIEWS,
      ...SEARCH,
      selectedCount: 2,
      clearSelectionLabel: "Clear selection",
      slots: {
        ...TABLE,
        actions: "New project",
        toolbar: "Filters",
        bulkActions: "Archive",
        footer: "Pagination",
      },
    },
  },
  // `data-tone="inverse"` on the root.
  {
    name: "tone/inverse",
    props: {
      ...HEADING,
      ...VIEWS,
      search: {},
      selectedCount: 1,
      tone: "inverse",
      slots: TABLE,
    },
  },
];

/**
 * Cases whose panel a server never renders: open from the start, or opened
 * by the fixture's button. The browser scenarios' alone.
 */
export const RESOURCE_PAGE_BROWSER_CASES: BlockCase<ResourcePageCaseProps>[] = [
  {
    name: "edit: open from the start",
    props: { title: "Projects", defaultPanel: "edit", edit: EDIT, slots: EDIT_SLOTS },
  },
  // No description: the sheet is named by its title alone.
  {
    name: "edit: no description, submitting",
    props: {
      title: "Projects",
      defaultPanel: "edit",
      edit: { title: "Edit project", submitLabel: "Save", cancelLabel: "Cancel", submitting: true },
      slots: EDIT_SLOTS,
    },
  },
  {
    name: "delete: open from the start",
    props: { title: "Projects", defaultPanel: "delete", remove: REMOVE, slots: TABLE },
  },
  {
    name: "delete: confirming",
    props: {
      title: "Projects",
      defaultPanel: "delete",
      remove: { ...REMOVE, confirming: true },
      slots: TABLE,
    },
  },
  // A panel asked for with nothing to show in it opens nothing.
  {
    name: "edit: asked for without an edit",
    props: { title: "Projects", defaultPanel: "edit", slots: TABLE },
  },
  {
    name: "edit: opener",
    props: { title: "Projects", opener: "edit", edit: EDIT, remove: REMOVE, slots: EDIT_SLOTS },
  },
  {
    name: "delete: opener",
    props: { title: "Projects", opener: "delete", edit: EDIT, remove: REMOVE, slots: EDIT_SLOTS },
  },
];
