import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { BlockTodoFilter, BlockTodoItemData } from "@ui-organized/blocks-core";

/** One task on a TodoList: blocks-core's shape, with every text field a string. */
export type TodoListItem = BlockTodoItemData;

/** Which tasks a TodoList shows. */
export type TodoListFilter = BlockTodoFilter;

/** The field a TodoList adds tasks from. */
export interface TodoListAdd {
  /** Names the field. Not drawn: the placeholder and the button say what it is for. */
  label: string;
  /** Shown in the empty field, such as "Add a task". */
  placeholder?: string;
  /** The button's text, such as "Add". */
  submitLabel: string;
}

export interface TodoListProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** The list's name, as a heading at `headingLevel`. It also names the list, unless `aria-label` or `aria-labelledby` does. */
  title: ReactNode;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons at the end of the header. */
  actions?: ReactNode;
  /** The tasks, in order. The list never changes them: it reports what the reader did. */
  items: TodoListItem[];
  /** Runs when a task is ticked or unticked. */
  onItemCheckedChange?: (id: string, completed: boolean) => void;
  /** Draws a field to add a task. */
  add?: TodoListAdd;
  /** Runs with a new task's label, trimmed. An empty one is refused. The field clears, and keeps focus. */
  onItemAdd?: (label: string) => void;
  /** Draws a remove button on each task, and runs with its id. Focus moves to the next task. */
  onItemRemove?: (id: string) => void;
  /** Names a task's remove button. `{label}` is the task's label. Defaults to "Remove {label}". */
  removeLabel?: string;
  /** The tasks shown, when the page holds it. Pair it with `onFilterChange`. */
  filter?: TodoListFilter;
  /** The tasks shown at first, when the list holds it. Defaults to `all`. */
  defaultFilter?: TodoListFilter;
  /** Runs with the filter the reader picks. */
  onFilterChange?: (filter: TodoListFilter) => void;
  /** The filter's three choices. The filter is drawn only when they are given. */
  filterLabels?: Record<TodoListFilter, string>;
  /** Names the filter. Defaults to "Show". */
  filterLabel?: string;
  /** A line under the list, such as "Tasks left: {count}": `{count}` is how many are not done. */
  remainingLabel?: string;
  /** Draws a button that reports `onClearCompleted`, while any task is done. */
  clearCompletedLabel?: string;
  /** Runs when "Clear completed" is pressed. Remove the done tasks from here. */
  onClearCompleted?: () => void;
  /** What shows when there are no tasks at all. */
  empty?: ReactNode;
  /** What shows when there are tasks, but none under the filter. */
  emptyFiltered?: ReactNode;
  /** Said by a polite live region when it changes, such as "Task added". Not drawn. */
  statusLabel?: string;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
