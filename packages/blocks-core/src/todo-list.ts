/**
 * TodoList: a list of tasks to tick off, with a field to add one, a filter,
 * and a button that clears the done ones.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/todo-list.css`.
 *
 * The list is controlled: the caller holds the items, and the block reports
 * what the reader did. The filter is the block's own view of them.
 */
import { cva, type VariantProps } from "class-variance-authority";
import { formatCartLabel } from "./cart.js";
import type { BlockTodoFilter, BlockTodoItemData } from "./collab.js";

/**
 * A TodoList's root. Not a section band, so it carries no section classes,
 * and it has no variants: the recipe is the one place its class is written.
 */
export const blockTodoListStyles = cva("block-todo-list");

export type BlockTodoListVariants = VariantProps<typeof blockTodoListStyles>;

/** The filters, in the order a TodoList offers them. */
export const TODO_FILTERS: readonly BlockTodoFilter[] = ["all", "active", "completed"];

/** The English defaults of a TodoList's screen-reader strings. */
export const TODO_LIST_LABELS = {
  /** Names a task's remove button. `{label}` is the task's label. */
  remove: "Remove {label}",
  /** Names the filter. */
  filter: "Show",
} as const;

/** The filter a TodoList shows: `value` when it is one, `all` otherwise. */
export function todoFilter(value: string | null | undefined): BlockTodoFilter {
  return (TODO_FILTERS as readonly string[]).includes(value ?? "")
    ? (value as BlockTodoFilter)
    : "all";
}

/** The tasks a filter shows, in the caller's order. */
export function filterTodoItems<T extends Pick<BlockTodoItemData, "completed">>(
  items: readonly T[],
  filter: BlockTodoFilter,
): T[] {
  if (filter === "active") return items.filter((item) => !item.completed);
  if (filter === "completed") return items.filter((item) => !!item.completed);
  return items.slice();
}

/** How many tasks are not done. */
export function todoRemaining(items: readonly Pick<BlockTodoItemData, "completed">[]): number {
  return items.reduce((count, item) => count + (item.completed ? 0 : 1), 0);
}

/** Whether any task is done, which is when "Clear completed" shows. */
export function todoHasCompleted(items: readonly Pick<BlockTodoItemData, "completed">[]): boolean {
  return items.some((item) => !!item.completed);
}

/** The caller's remaining template with `{count}` in. */
export function formatTodoRemaining(template: string, count: number): string {
  return formatCartLabel(template, { count });
}

/** A task's remove button's name: `template` with `{label}` in. */
export function formatTodoRemove(template: string, label: string): string {
  return formatCartLabel(template, { label });
}

/** A new task's label: the text trimmed, or `null` when nothing is left, which is refused. */
export function todoLabel(text: string | null | undefined): string | null {
  const label = (text ?? "").trim();
  return label === "" ? null : label;
}

/**
 * Where focus goes once the tasks `goneIds` have left the list a reader sees
 * (removed, cleared, or filtered out after a tick): the id of the first task
 * after the first of them that stays, or of the last one before it that
 * stays, or `null` when none stays, which sends focus to the empty state.
 * `items` is the list as it was drawn before the change.
 */
export function nextTodoFocus(
  items: readonly Pick<BlockTodoItemData, "id">[],
  goneIds: string | readonly string[],
): string | null {
  const gone = new Set(typeof goneIds === "string" ? [goneIds] : goneIds);
  const stays = (item: Pick<BlockTodoItemData, "id">) => !gone.has(item.id);
  const first = items.findIndex((item) => gone.has(item.id));
  if (first === -1) return items.find(stays)?.id ?? null;
  const after = items.slice(first + 1).find(stays);
  if (after != null) return after.id;
  const before = items.slice(0, first).reverse().find(stays);
  return before?.id ?? null;
}
