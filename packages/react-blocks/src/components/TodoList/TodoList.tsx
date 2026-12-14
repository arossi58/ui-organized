import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Button,
  Checkbox,
  Input,
  SegmentedControl,
  internalGlyph as glyph,
} from "@ui-organized/react";
import {
  TODO_FILTERS,
  TODO_LIST_LABELS,
  blockTodoListStyles,
  cx,
  filterTodoItems,
  formatTodoRemaining,
  formatTodoRemove,
  nextTodoFocus,
  todoFilter,
  todoHasCompleted,
  todoLabel,
  todoRemaining,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { TodoListFilter, TodoListProps } from "./TodoList.types.js";

/** What the empty state's first tab stop may be. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A list of tasks: tick one off, add one, filter them, and clear the done
 * ones.
 *
 * The list is controlled and holds no tasks. Ticking, adding, removing and
 * clearing are reported for the caller to make; the filter is the list's own
 * view of the caller's tasks. When a task leaves the view (removed, cleared,
 * or ticked under a filter that hides it), focus moves to the next task, the
 * one before when it was the last, or the empty state.
 */
export const TodoList = forwardRef<HTMLElement, TodoListProps>(function TodoList(
  {
    title,
    headingLevel = 2,
    description,
    actions,
    items,
    onItemCheckedChange,
    add,
    onItemAdd,
    onItemRemove,
    removeLabel = TODO_LIST_LABELS.remove,
    filter,
    defaultFilter = "all",
    onFilterChange,
    filterLabels,
    filterLabel = TODO_LIST_LABELS.filter,
    remainingLabel,
    clearCompletedLabel,
    onClearCompleted,
    empty,
    emptyFiltered,
    statusLabel,
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  const [ownFilter, setOwnFilter] = useState<TodoListFilter>(defaultFilter);
  const chosen = todoFilter(filter ?? ownFilter);
  const choose = (value: string) => {
    const next = todoFilter(value);
    if (next === chosen) return;
    if (filter === undefined) setOwnFilter(next);
    onFilterChange?.(next);
  };
  const shown = filterTodoItems(items, chosen);

  // Where focus goes once tasks have left the view: decided when the reader
  // acts, while the tasks around them are still known, and carried out once
  // the caller's items no longer show them.
  const list = useRef<HTMLDivElement>(null);
  const emptyRegion = useRef<HTMLDivElement>(null);
  const pending = useRef<{ drawn: string[]; gone: string[] } | null>(null);
  const leaving = (gone: string[]) => {
    pending.current = { drawn: shown.map((item) => item.id), gone };
  };
  useEffect(() => {
    const move = pending.current;
    if (move == null) return;
    pending.current = null;
    const visible = new Set(filterTodoItems(items, chosen).map((item) => item.id));
    if (move.gone.some((id) => visible.has(id))) return;
    const next = nextTodoFocus(
      move.drawn.map((id) => ({ id })),
      move.gone,
    );
    // The row named, or failing that (a disabled task has nothing to focus)
    // the nearest one after it, then before it.
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-todo-id]") ?? [])];
    const at = rows.findIndex((el) => el.dataset.todoId === next);
    const order = at === -1 ? [] : [...rows.slice(at), ...rows.slice(0, at).reverse()];
    const target = order
      .map(
        (row) =>
          row.querySelector<HTMLElement>(".block-todo-list__remove:not([disabled])") ??
          row.querySelector<HTMLElement>("input:not([disabled])"),
      )
      .find((el) => el != null);
    if (target != null) {
      target.focus();
      return;
    }
    const region = emptyRegion.current;
    (region?.querySelector<HTMLElement>(FOCUSABLE) ?? region)?.focus();
  }, [items, chosen]);

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  const [announcement, setAnnouncement] = useState("");
  const lastStatus = useRef(statusLabel);
  useEffect(() => {
    if (lastStatus.current === statusLabel) return;
    lastStatus.current = statusLabel;
    setAnnouncement(statusLabel ?? "");
  }, [statusLabel]);

  // The new task's text, which the field holds until it is added.
  const [draft, setDraft] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Refused or not, focus goes back to the field: the next keystroke is for it.
    field.current?.focus();
    const label = todoLabel(draft);
    if (label == null) return;
    onItemAdd?.(label);
    setDraft("");
  };

  const check = (id: string, completed: boolean) => {
    // Ticked under a filter that hides it, the task leaves the view.
    if (chosen !== "all") leaving([id]);
    onItemCheckedChange?.(id, completed);
  };
  const remove = (id: string) => {
    leaving([id]);
    onItemRemove?.(id);
  };
  const clear = () => {
    leaving(shown.filter((item) => item.completed).map((item) => item.id));
    onClearCompleted?.();
  };

  const showsClear = clearCompletedLabel != null && todoHasCompleted(items);

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockTodoListStyles(), className),
      ref: ref as never,
    },
    <>
      <div className="block-todo-list__header">
        <div className="block-todo-list__heading">
          {createElement(
            `h${headingLevel}`,
            { id: titleId, className: "block-todo-list__title text-strong-heading-small" },
            title,
          )}
          {description != null && (
            <p className="block-todo-list__description text-default-body-medium">{description}</p>
          )}
        </div>
        {actions != null && <div className="block-todo-list__actions">{actions}</div>}
      </div>
      {add != null && (
        <form className="block-todo-list__add" noValidate onSubmit={submit}>
          <div className="block-todo-list__field">
            <Input
              ref={field}
              aria-label={add.label}
              placeholder={add.placeholder}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              autoComplete="off"
            />
          </div>
          <Button type="submit" intent="secondary">
            {add.submitLabel}
          </Button>
        </form>
      )}
      {filterLabels != null && (
        <div className="block-todo-list__filter">
          <SegmentedControl
            size="sm"
            aria-label={filterLabel}
            items={TODO_FILTERS.map((value) => ({ value, label: filterLabels[value] }))}
            value={chosen}
            onValueChange={choose}
          />
        </div>
      )}
      <div ref={list} className="block-todo-list__list">
        {shown.length > 0 ? (
          <ul className="block-todo-list__items">
            {shown.map((item) => (
              <li
                key={item.id}
                className="block-todo-list__item"
                data-todo-id={item.id}
                data-completed={item.completed ? "" : undefined}
              >
                <div className="block-todo-list__text">
                  <Checkbox
                    label={item.label}
                    checked={!!item.completed}
                    disabled={item.disabled}
                    onCheckedChange={(completed) => check(item.id, completed)}
                  />
                  {item.description != null && (
                    <p className="block-todo-list__description text-default-body-small">
                      {item.description}
                    </p>
                  )}
                </div>
                {onItemRemove != null && (
                  <Button
                    intent="ghost"
                    size="sm"
                    icon={glyph("trash")}
                    aria-label={formatTodoRemove(removeLabel, item.label)}
                    disabled={item.disabled}
                    className="block-todo-list__remove"
                    onClick={() => remove(item.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div ref={emptyRegion} className="block-todo-list__empty" tabIndex={-1}>
            {items.length === 0 ? empty : emptyFiltered}
          </div>
        )}
      </div>
      {(remainingLabel != null || showsClear) && (
        <div className="block-todo-list__footer">
          {remainingLabel != null && (
            <p className="block-todo-list__remaining text-default-body-small">
              {formatTodoRemaining(remainingLabel, todoRemaining(items))}
            </p>
          )}
          {showsClear && (
            <Button intent="ghost" size="sm" className="block-todo-list__clear" onClick={clear}>
              {clearCompletedLabel}
            </Button>
          )}
        </div>
      )}
      <p className="block-todo-list__status" role="status">
        {announcement}
      </p>
    </>,
  );
});
