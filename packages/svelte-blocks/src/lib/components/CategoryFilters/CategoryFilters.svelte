<!--
  The filters beside a list of products: groups of checkboxes, radios and
  ranges that open and close, with what is chosen shown as removable chips.

  `responsive` keeps the panel in place where the block is wide enough and puts
  it in a Sheet behind a button where it isn't. Both are rendered, and the
  block's own width shows one; the Sheet's content exists only while it is
  open. The block filters nothing itself: it reports the value, and the caller
  narrows the list and passes back how many are left. React's CategoryFilters
  renders the same markup.
-->
<script lang="ts">
  import {
    Accordion,
    Button,
    Checkbox,
    RadioGroup,
    Range,
    Sheet,
    SheetClose,
    SheetContent,
    SheetFooter,
    SheetTitle,
    SheetTrigger,
    Tag,
    type AccordionItem,
  } from "@ui-organized/svelte";
  import {
    activeFilterCountLabel,
    activeFilterFocusIndex,
    activeFilterKey,
    activeFilters,
    blockCategoryFiltersStyles,
    clearFilters,
    cx,
    filterGroupValues,
    filterOptionLabel,
    filterRange,
    filterValueLabel,
    removeActiveFilter,
    removeFilterLabel,
    setFilterRangeEnd,
    toggleFilterValue,
    type BlockActiveFilterData,
  } from "@ui-organized/blocks-core";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import type { CategoryFiltersProps, CategoryFiltersValue } from "../../types.js";

  /** The panel in place, and the Sheet: each holds the filters, and focus stays in its own. */
  const SCOPE = ".block-category-filters__panel, .block-category-filters__sheet";
  const TITLE = ".block-category-filters__title";
  const CHIP_REMOVE = ".block-category-filters__chip .tag__remove";

  let {
    groups,
    value = $bindable(),
    defaultValue,
    onFiltersChange,
    variant = "responsive",
    title,
    headingLevel = 2,
    triggerLabel,
    applyLabel,
    clearLabel,
    showActive = true,
    removeLabel = "Remove filter: {label}",
    activeCountLabel = "Active filters: {count}",
    rangeMinLabel = "Minimum",
    rangeMaxLabel = "Maximum",
    resultsLabel,
    children,
    as = "div",
    class: className,
    ...rest
  }: CategoryFiltersProps = $props();

  // The filters chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => value, (next) => (value = next));

  const titleId = $props.id();
  const groupLevel = $derived(Math.min(headingLevel + 1, 6) as 2 | 3 | 4 | 5 | 6);
  const responsive = $derived(variant === "responsive");

  // What is chosen before any is given or changed: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialValue: CategoryFiltersValue = defaultValue ?? {};
  const current = $derived(kept.current ?? initialValue);
  const active = $derived(activeFilters(groups, current));
  const count = $derived(active.length);

  function change(next: CategoryFiltersValue) {
    if (next === current) return;
    kept.current = next;
    onFiltersChange?.(next);
  }

  let open = $state(false);

  // A removed chip and a pressed "clear" both take the focused button away
  // with them. Once the chips have changed, focus moves to the chip that took
  // its place, or to the title: within the panel or the Sheet it was in.
  let move: { scope: Element; index: number } | null = null;
  $effect(() => {
    void active;
    const pending = move;
    if (!pending) return;
    move = null;
    const chips = pending.scope.querySelectorAll<HTMLElement>(CHIP_REMOVE);
    const target =
      (pending.index >= 0 ? chips[pending.index] : undefined) ??
      pending.scope.querySelector<HTMLElement>(TITLE);
    target?.focus();
  });

  function remove(event: MouseEvent, chip: BlockActiveFilterData, at: number) {
    const scope = (event.currentTarget as Element).closest(SCOPE);
    if (scope) move = { scope, index: activeFilterFocusIndex(count - 1, at) };
    change(removeActiveFilter(current, groups, chip));
  }

  function clear(event: MouseEvent) {
    const scope = (event.currentTarget as Element).closest(SCOPE);
    if (scope) move = { scope, index: -1 };
    change(clearFilters());
  }

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  let announcement = $state("");
  // svelte-ignore state_referenced_locally
  let lastResults = resultsLabel;
  $effect(() => {
    const now = resultsLabel;
    if (lastResults === now) return;
    lastResults = now;
    announcement = now ?? "";
  });
</script>

<!-- One group's control, as the Accordion's content: handed the item, whose value is the
     group's id. -->
{#snippet control(item: AccordionItem)}
  {@const group = groups.find((entry) => entry.id === item.value)}
  {#if group == null}
    <!-- No group by that id: nothing to draw. -->
  {:else if group.type === "range"}
    {@const format = (amount: number) => filterValueLabel(group.valueLabel, amount)}
    <!--
      Two single-thumb Ranges, each stopping at the other. The block still
      decides each end (`heldValue`): a Range moved past the other end goes
      back to where the block held it.
    -->
    {@const lowEnd = heldValue<number>(
      () => filterRange(group, current)[0],
      (next) => {
        if (next != null) change(setFilterRangeEnd(current, group, "low", next));
      },
    )}
    {@const highEnd = heldValue<number>(
      () => filterRange(group, current)[1],
      (next) => {
        if (next != null) change(setFilterRangeEnd(current, group, "high", next));
      },
    )}
    <div class="block-category-filters__range">
      <Range
        aria-label={rangeMinLabel}
        size="sm"
        min={group.min}
        max={group.max}
        step={group.step}
        bind:value={lowEnd.get, lowEnd.set}
        formatValue={format}
      />
      <Range
        aria-label={rangeMaxLabel}
        size="sm"
        min={group.min}
        max={group.max}
        step={group.step}
        bind:value={highEnd.get, highEnd.set}
        formatValue={format}
      />
    </div>
  {:else if group.type === "radio"}
    <!--
      An empty value is no option's, so nothing is chosen. The block still
      decides the value (`heldValue`), as it does each checkbox's below: a
      control whose change the caller doesn't make goes back.
    -->
    {@const choice = heldValue<string>(
      () => filterGroupValues(group, current)[0] ?? "",
      (next) => {
        if (next != null) change(toggleFilterValue(current, group, next, true));
      },
    )}
    <RadioGroup
      class="block-category-filters__options"
      aria-label={group.label}
      options={group.options.map((option) => ({
        value: option.value,
        label: filterOptionLabel(option),
        disabled: option.disabled,
      }))}
      bind:value={choice.get, (next) => choice.set(next ?? undefined)}
    />
  {:else}
    <ul class="block-category-filters__options">
      {#each group.options as option (option.value)}
        {@const ticked = heldValue<boolean>(
          () => filterGroupValues(group, current).includes(option.value),
          (on) => change(toggleFilterValue(current, group, option.value, on === true)),
        )}
        <li class="block-category-filters__option">
          <Checkbox
            label={filterOptionLabel(option)}
            bind:checked={ticked.get, (on) => ticked.set(on === true)}
            disabled={option.disabled}
          />
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

{#snippet clearButton()}
  {#if clearLabel != null && count > 0}
    <Button intent="ghost" size="sm" class="block-category-filters__clear" onclick={clear}>
      {clearLabel}
    </Button>
  {/if}
{/snippet}

<!-- Drawn in the panel and, while it is open, in the Sheet. -->
{#snippet body()}
  <div class="block-category-filters__body">
    {#if showActive && count > 0}
      <ul class="block-category-filters__active">
        {#each active as chip, at (activeFilterKey(chip))}
          <li class="block-category-filters__chip">
            <Tag
              variant="neutral"
              appearance="subtle"
              removeLabel={removeFilterLabel(removeLabel, chip.label)}
              onRemove={(event) => remove(event, chip, at)}
            >
              {chip.label}
            </Tag>
          </li>
        {/each}
      </ul>
    {/if}
    <Accordion
      class="block-category-filters__groups"
      size="sm"
      headingLevel={groupLevel}
      defaultValue={groups.map((group) => group.id)}
      items={groups.map((group) => ({ value: group.id, title: group.label, content: control }))}
    />
  </div>
{/snippet}

{#snippet content()}
  <div class="block-category-filters__layout">
    {#if responsive}
      <div class="block-category-filters__bar">
        <SheetTrigger class="btn btn--secondary btn--md block-category-filters__trigger">
          {triggerLabel}
          {#if count > 0}
            <Tag class="block-category-filters__count" variant="brand" size="sm" shape="pill">
              <span aria-hidden="true">{count}</span>
              <span class="block-category-filters__sr">
                {activeFilterCountLabel(activeCountLabel, count)}
              </span>
            </Tag>
          {/if}
        </SheetTrigger>
      </div>
    {/if}
    <div class="block-category-filters__panel" role="group" aria-labelledby={titleId}>
      <div class="block-category-filters__header">
        <svelte:element
          this={`h${headingLevel}`}
          id={titleId}
          class="block-category-filters__title text-strong-heading-small"
          tabindex="-1"
        >
          {title}
        </svelte:element>
        {@render clearButton()}
      </div>
      {@render body()}
    </div>
    {#if resultsLabel !== undefined}
      <p class="block-category-filters__status" role="status">{announcement}</p>
    {/if}
    {#if children}
      <div class="block-category-filters__content">{@render children()}</div>
    {/if}
    {#if responsive && open}
      <SheetContent side="start" size="sm" class="block-category-filters__sheet">
        <SheetTitle class="block-category-filters__title" tabindex={-1}>{title}</SheetTitle>
        {@render body()}
        <SheetFooter class="block-category-filters__footer">
          {#if resultsLabel !== undefined}
            <p class="block-category-filters__results text-default-body-medium" role="status">
              {resultsLabel}
            </p>
          {/if}
          {@render clearButton()}
          <SheetClose class="btn btn--primary btn--md block-category-filters__apply">
            {applyLabel}
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    {/if}
  </div>
{/snippet}

<svelte:element
  this={as}
  {...rest}
  class={cx(blockCategoryFiltersStyles({ variant, content: children != null }), className)}
>
  {#if responsive}
    <Sheet bind:open>{@render content()}</Sheet>
  {:else}
    {@render content()}
  {/if}
</svelte:element>
