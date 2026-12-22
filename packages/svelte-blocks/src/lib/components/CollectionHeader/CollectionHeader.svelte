<!--
  The top of a listing page: its heading, one featured entry, and the controls
  that narrow the list, a tab per category and a search box.

  It owns no list. The page puts its own under it and shares the state:
  `category` and `query` in (bindable), `onCategoryChange` and `onQueryChange`
  out. So it does no matching and draws no live region; the list block under
  it says how many entries a change left. React's CollectionHeader renders the
  same markup.
-->
<script lang="ts">
  import { SearchInput, Tabs } from "@ui-organized/svelte";
  import {
    FILTER_ALL,
    blockCollectionHeaderStyles,
    cx,
    filterTabId,
    filterTabValue,
    resolveFilterId,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import Section from "../Section/Section.svelte";
  import type { CollectionHeaderProps } from "../../types.js";

  let {
    title,
    description,
    actions,
    headingLevel = 1,
    align = "start",
    categories,
    allLabel,
    category = $bindable(),
    defaultCategory = null,
    onCategoryChange,
    search,
    query = $bindable(),
    defaultQuery = "",
    onQueryChange,
    featured,
    filterLabel = "Category",
    class: className,
    ...rest
  }: CollectionHeaderProps = $props();

  // The category and search chosen, kept past a change to a spread caller's props.
  const keptCategory = keptValue(() => category, (next) => (category = next));
  const keptQuery = keptValue(() => query, (next) => (query = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // What is chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialCategory = defaultCategory;
  // svelte-ignore state_referenced_locally
  const initialQuery = defaultQuery;
  const chosen = $derived(
    categories
      ? resolveFilterId(
          categories,
          keptCategory.current !== undefined ? keptCategory.current : initialCategory,
        )
      : null,
  );
  const searched = $derived(keptQuery.current ?? initialQuery);

  function chooseCategory(next: string | null) {
    if (next === chosen) return;
    keptCategory.current = next;
    onCategoryChange?.(next);
  }
  function changeQuery(next: string) {
    if (next === searched) return;
    keptQuery.current = next;
    onQueryChange?.(next);
  }

  // The Tabs' value, by position, and the box's text: each still the block's
  // to decide, so one the caller holds stays put whatever is pressed or typed.
  const tab = heldValue<string | number>(
    () => filterTabValue(categories ?? [], chosen),
    (next) => chooseCategory(filterTabId(categories ?? [], next ?? FILTER_ALL)),
  );
  const text = heldValue<string | number>(
    () => searched,
    (next) => changeQuery(String(next ?? "")),
  );

  const controls = $derived(categories != null || search != null);
</script>

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockCollectionHeaderStyles({ align }), className)}
>
  <div class="block-collection-header__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if featured}
      <div class="block-collection-header__featured">{@render featured()}</div>
    {/if}
    {#if controls}
      <div class="block-collection-header__controls">
        {#if categories != null}
          <!-- Tabs takes no accessible name, so the group names the filter. Every
               panel is empty: the page's own list is what the tabs narrow. -->
          <div class="block-collection-header__filter" role="group" aria-label={filterLabel}>
            <Tabs
              tabs={[
                { value: FILTER_ALL, label: allLabel ?? "", content: "" },
                ...categories.map((entry, index) => ({
                  value: String(index),
                  label: entry.label,
                  content: "",
                })),
              ]}
              bind:value={tab.get, tab.set}
            />
          </div>
        {/if}
        {#if search != null}
          <div class="block-collection-header__search">
            <SearchInput
              aria-label={search.label ?? "Search"}
              placeholder={search.placeholder}
              bind:value={text.get, text.set}
            />
          </div>
        {/if}
      </div>
    {/if}
  </div>
</Section>
