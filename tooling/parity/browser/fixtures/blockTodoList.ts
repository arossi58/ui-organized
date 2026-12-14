/**
 * The cases TodoList is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title`, `description`, every `*Label`, `add`'s
 * three fields, `filterLabels`, and the tasks as blocks-core's
 * `BlockTodoItemData`, as they are. `as` stands for React's `render`, as in
 * `blockLayout.ts`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. TodoList has three: `actions` (the header's), `empty` (no
 * tasks at all) and `emptyFiltered` (none under the filter). The empty state's
 * wrapper is drawn whenever no task shows, with the slot in it or nothing.
 *
 * ── Two props that are the fixture's, not the block's ───────────────────────
 *
 *  - `held: true` plays the caller. The fixture holds `items` and
 *    `statusLabel` in state, starting from the case's, and in the same tick:
 *     - on `onItemCheckedChange(id, completed)` sets that task's `completed`,
 *       and `statusLabel` to `"<id>: done"` or `"<id>: not done"`;
 *     - on `onItemAdd(label)` appends `{ id: "new-<n>", label }`, where `<n>`
 *       is how many tasks there were, and sets `statusLabel` to
 *       `"<label> added"`;
 *     - on `onItemRemove(id)` drops that task, and sets `statusLabel` to
 *       `"<id> removed"`;
 *     - on `onClearCompleted()` drops every completed task, and sets
 *       `statusLabel` to `"Cleared"`.
 *    It passes all four listeners. Without `held` the fixture passes `items`
 *    and `statusLabel` straight through, and only the listeners below.
 *  - `removable: true` passes an `onItemRemove` that does nothing (without
 *    `held`), so each task has a remove button. `held` passes its own.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Every default (`headingLevel` 2, `defaultFilter` "all", `filterLabel`
 * "Show", `removeLabel` "Remove {label}"). A task is the library Checkbox with
 * its `label` and no size; its remove button the library Button
 * (`intent="ghost"`, `size="sm"`, the system `trash` glyph); the add field the
 * library Input with `aria-label` and `autocomplete="off"`, beside a
 * `type="submit"` Button (`intent="secondary"`); the filter the library
 * SegmentedControl (`size="sm"`) over all, active and completed in that
 * order. See `port-notes/TodoList.md`.
 */
import type { BlockTodoFilter, BlockTodoItemData } from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `empty`, `emptyFiltered`. `held` and `removable`: see above. */
export type TodoListCaseProps = {
  title: string;
  headingLevel?: HeadingLevel;
  description?: string;
  items: BlockTodoItemData[];
  add?: { label: string; placeholder?: string; submitLabel: string };
  removeLabel?: string;
  filter?: BlockTodoFilter;
  defaultFilter?: BlockTodoFilter;
  filterLabels?: Record<BlockTodoFilter, string>;
  filterLabel?: string;
  remainingLabel?: string;
  clearCompletedLabel?: string;
  statusLabel?: string;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
  held?: boolean;
  removable?: boolean;
};

export const TODO_ITEMS: BlockTodoItemData[] = [
  { id: "agenda", label: "Draft the agenda", completed: true },
  { id: "room", label: "Book the room", description: "Seats twelve." },
  { id: "invites", label: "Send the invites" },
  { id: "lunch", label: "Order lunch", completed: true, disabled: true },
];

export const TODO_FILTER_LABELS = { all: "All", active: "Active", completed: "Done" };
export const TODO_ADD = { label: "New task", placeholder: "Add a task", submitLabel: "Add" };

const BASE = { title: "Today", items: TODO_ITEMS };

export const TODO_LIST_CASES: BlockCase<TodoListCaseProps>[] = [
  // A <section> named by its h2, its tasks a <ul> of Checkboxes; done ones struck through.
  { name: "default", props: BASE },
  { name: "headingLevel/3", props: { ...BASE, headingLevel: 3 } },
  { name: "description", props: { ...BASE, description: "Before Friday." } },
  { name: "actions", props: { ...BASE, slots: { actions: "Sort" } } },
  // A form of an Input named by add.label and a submit Button.
  { name: "add", props: { ...BASE, add: TODO_ADD } },
  {
    name: "add, no placeholder",
    props: { ...BASE, add: { label: "New task", submitLabel: "Add" } },
  },
  // A remove button on every task, named by it; a disabled task's is disabled.
  { name: "removable", props: { ...BASE, removable: true } },
  { name: "removeLabel", props: { ...BASE, removable: true, removeLabel: "Delete {label}" } },
  // A SegmentedControl named "Show", All chosen.
  { name: "filterLabels", props: { ...BASE, filterLabels: TODO_FILTER_LABELS } },
  {
    name: "filterLabel",
    props: { ...BASE, filterLabels: TODO_FILTER_LABELS, filterLabel: "Tasks to show" },
  },
  {
    name: "defaultFilter/active",
    props: { ...BASE, filterLabels: TODO_FILTER_LABELS, defaultFilter: "active" },
  },
  {
    name: "filter/completed, controlled",
    props: { ...BASE, filterLabels: TODO_FILTER_LABELS, filter: "completed" },
  },
  // Filtered with no filter drawn.
  { name: "defaultFilter/active, no filter", props: { ...BASE, defaultFilter: "active" } },
  { name: "remainingLabel", props: { ...BASE, remainingLabel: "Tasks left: {count}" } },
  { name: "clearCompletedLabel", props: { ...BASE, clearCompletedLabel: "Clear completed" } },
  // Nothing is done, so there is nothing to clear: no footer.
  {
    name: "clearCompletedLabel, none done",
    props: {
      ...BASE,
      items: TODO_ITEMS.filter((item) => !item.completed),
      clearCompletedLabel: "Clear completed",
    },
  },
  // No tasks: the empty state, with `empty` in it; `emptyFiltered` is not drawn.
  {
    name: "empty",
    props: { ...BASE, items: [], slots: { empty: "Nothing to do", emptyFiltered: "None here" } },
  },
  // No tasks and no slot: the empty state's wrapper, with nothing in it.
  { name: "empty, no slot", props: { ...BASE, items: [] } },
  // Tasks, none under the filter: `emptyFiltered`.
  {
    name: "emptyFiltered",
    props: {
      ...BASE,
      items: TODO_ITEMS.filter((item) => !item.completed),
      filter: "completed",
      filterLabels: TODO_FILTER_LABELS,
      slots: { empty: "Nothing to do", emptyFiltered: "None here" },
    },
  },
  // The live region starts empty whatever statusLabel says.
  { name: "statusLabel", props: { ...BASE, statusLabel: "Loaded" } },
  {
    name: "everything",
    props: {
      ...BASE,
      description: "Before Friday.",
      add: TODO_ADD,
      removable: true,
      filterLabels: TODO_FILTER_LABELS,
      remainingLabel: "Tasks left: {count}",
      clearCompletedLabel: "Clear completed",
      slots: { actions: "Sort", emptyFiltered: "None here" },
    },
  },
  { name: "as/div", props: { ...BASE, as: "div" } },
  // Named by aria-label: the title no longer names the list.
  { name: "aria-label", props: { ...BASE, "aria-label": "Tasks for today" } },
  // The caller's part, for the scenarios that change the tasks.
  {
    name: "held",
    props: {
      ...BASE,
      held: true,
      add: TODO_ADD,
      filterLabels: TODO_FILTER_LABELS,
      remainingLabel: "Tasks left: {count}",
      clearCompletedLabel: "Clear completed",
      slots: { empty: "Nothing to do", emptyFiltered: "None here" },
    },
  },
];
