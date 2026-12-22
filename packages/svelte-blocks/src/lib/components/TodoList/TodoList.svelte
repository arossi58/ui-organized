<!--
  A list of tasks: tick one off, add one, filter them, and clear the done
  ones.

  The list is controlled and holds no tasks. Ticking, adding, removing and
  clearing are reported for the caller to make; the filter is the list's own
  view of the caller's tasks. When a task leaves the view (removed, cleared,
  or ticked under a filter that hides it), focus moves to the next task, the
  one before when it was the last, or the empty state. React's TodoList
  renders the same markup.
-->
<script lang="ts">
  import {
    Button,
    Checkbox,
    Input,
    SegmentedControl,
    internalGlyph as glyph,
  } from "@ui-organized/svelte";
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
  import { announcement } from "../../internal/announce.svelte.js";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import type { TodoListProps } from "../../types.js";

  /** What the empty state's first tab stop may be. */
  const FOCUSABLE = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(", ");

  let {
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
    filter = $bindable(),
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
    as = "section",
    class: className,
    ...rest
  }: TodoListProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // The filter chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialFilter = defaultFilter;
  // The filter picked, kept past a change to a spread caller's props.
  const kept = keptValue(() => filter, (next) => (filter = next));
  const chosen = $derived(todoFilter(kept.current ?? initialFilter));
  function choose(value: string | undefined) {
    const next = todoFilter(value);
    if (next === chosen) return;
    kept.current = next;
    onFilterChange?.(next);
  }
  // The control's value: still the block's to decide, so a filter the caller
  // holds stays chosen whatever is picked.
  const picked = heldValue<string>(() => chosen, choose);
  const shown = $derived(filterTodoItems(items, chosen));

  // Where focus goes once tasks have left the view: decided when the reader
  // acts, while the tasks around them are still known, and carried out once
  // the caller's items no longer show them.
  let list: HTMLDivElement | undefined = $state();
  let emptyRegion: HTMLDivElement | undefined = $state();
  let pending: { drawn: string[]; gone: string[] } | null = null;
  function leaving(gone: string[]) {
    pending = { drawn: shown.map((item) => item.id), gone };
  }
  $effect(() => {
    const visibleNow = filterTodoItems(items, chosen);
    const move = pending;
    if (move == null) return;
    pending = null;
    const visible = new Set(visibleNow.map((item) => item.id));
    if (move.gone.some((id) => visible.has(id))) return;
    const next = nextTodoFocus(
      move.drawn.map((id) => ({ id })),
      move.gone,
    );
    // The row named, or failing that (a disabled task has nothing to focus)
    // the nearest one after it, then before it.
    const rows = [...(list?.querySelectorAll<HTMLElement>("[data-todo-id]") ?? [])];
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
    (emptyRegion?.querySelector<HTMLElement>(FOCUSABLE) ?? emptyRegion)?.focus();
  });

  // Said after a change, never on the first render.
  const status = announcement(
    () => statusLabel,
    () => statusLabel ?? "",
  );

  // The new task's text, which the field holds until it is added.
  let draft = $state("");
  let form: HTMLFormElement | undefined = $state();
  function submit(event: SubmitEvent) {
    event.preventDefault();
    // Refused or not, focus goes back to the field: the next keystroke is for it.
    form?.querySelector<HTMLElement>("input")?.focus();
    const label = todoLabel(draft);
    if (label == null) return;
    onItemAdd?.(label);
    draft = "";
  }

  function check(id: string, completed: boolean) {
    // Ticked under a filter that hides it, the task leaves the view.
    if (chosen !== "all") leaving([id]);
    // After the Checkbox's own change has run: a task that leaves the view
    // takes its focused box with it, which Svelte can't do mid-flush.
    queueMicrotask(() => onItemCheckedChange?.(id, completed));
  }
  function remove(id: string) {
    leaving([id]);
    onItemRemove?.(id);
  }
  function clear() {
    leaving(shown.filter((item) => item.completed).map((item) => item.id));
    onClearCompleted?.();
  }

  const showsClear = $derived(clearCompletedLabel != null && todoHasCompleted(items));
</script>

<svelte:element
  this={as}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockTodoListStyles(), className)}
>
  <div class="block-todo-list__header">
    <div class="block-todo-list__heading">
      <svelte:element
        this={`h${headingLevel}`}
        id={titleId}
        class="block-todo-list__title text-strong-heading-small"
      >
        {title}
      </svelte:element>
      {#if description != null}
        <p class="block-todo-list__description text-default-body-medium">{description}</p>
      {/if}
    </div>
    {#if actions}
      <div class="block-todo-list__actions">{@render actions()}</div>
    {/if}
  </div>
  {#if add != null}
    <form bind:this={form} class="block-todo-list__add" novalidate onsubmit={submit}>
      <div class="block-todo-list__field">
        <Input
          aria-label={add.label}
          placeholder={add.placeholder}
          bind:value={() => draft, (next) => (draft = String(next ?? ""))}
          autocomplete="off"
        />
      </div>
      <Button type="submit" intent="secondary">{add.submitLabel}</Button>
    </form>
  {/if}
  {#if filterLabels != null}
    <div class="block-todo-list__filter">
      <SegmentedControl
        size="sm"
        aria-label={filterLabel}
        items={TODO_FILTERS.map((value) => ({ value, label: filterLabels[value] }))}
        bind:value={picked.get, picked.set}
      />
    </div>
  {/if}
  <div bind:this={list} class="block-todo-list__list">
    {#if shown.length > 0}
      <ul class="block-todo-list__items">
        {#each shown as item (item.id)}
          <!-- The page decides whether a task is done (`heldValue`): the
               Checkbox keeps a copy of its own once pressed, which would
               otherwise stay ticked when the page doesn't tick the task. -->
          {@const ticked = heldValue<boolean>(
            () => !!item.completed,
            (next) => check(item.id, next === true),
          )}
          <li
            class="block-todo-list__item"
            data-todo-id={item.id}
            data-completed={item.completed ? "" : undefined}
          >
            <div class="block-todo-list__text">
              <Checkbox
                label={item.label}
                disabled={item.disabled}
                bind:checked={ticked.get, ticked.set}
              />
              {#if item.description != null}
                <p class="block-todo-list__description text-default-body-small">
                  {item.description}
                </p>
              {/if}
            </div>
            {#if onItemRemove != null}
              <Button
                intent="ghost"
                size="sm"
                icon={glyph("trash")}
                aria-label={formatTodoRemove(removeLabel, item.label)}
                disabled={item.disabled}
                class="block-todo-list__remove"
                onclick={() => remove(item.id)}
              />
            {/if}
          </li>
        {/each}
      </ul>
    {:else}
      <div bind:this={emptyRegion} class="block-todo-list__empty" tabindex="-1">
        {#if items.length === 0}{@render empty?.()}{:else}{@render emptyFiltered?.()}{/if}
      </div>
    {/if}
  </div>
  {#if remainingLabel != null || showsClear}
    <div class="block-todo-list__footer">
      {#if remainingLabel != null}
        <p class="block-todo-list__remaining text-default-body-small">
          {formatTodoRemaining(remainingLabel, todoRemaining(items))}
        </p>
      {/if}
      {#if showsClear}
        <Button intent="ghost" size="sm" class="block-todo-list__clear" onclick={clear}>
          {clearCompletedLabel}
        </Button>
      {/if}
    </div>
  {/if}
  <p class="block-todo-list__status" role="status">{status.current}</p>
</svelte:element>
