<!--
  A heading over projects, in equal cells or a masonry, with a category filter
  to narrow them.

  The projects are a list, and each is an article whose title is a heading one
  level below the section's. A project with a link is one link, its title,
  stretched over the whole card. The filter is a row of tabs, and the chosen
  tab's panel holds the list; after it changes, a polite live region says how
  many projects are left. React's Portfolio renders the same markup.
-->
<script lang="ts">
  import { Tabs } from "@ui-organized/svelte";
  import {
    FILTER_ALL,
    blockPortfolioListStyles,
    blockPortfolioStyles,
    cx,
    filterCountLabel,
    filterPortfolio,
    filterTabId,
    filterTabValue,
    resolveFilterId,
  } from "@ui-organized/blocks-core";
  import BlockEntry from "../../internal/BlockEntry.svelte";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import Section from "../Section/Section.svelte";
  import type { PortfolioProps } from "../../types.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    columns = 3,
    aspectRatio = "landscape",
    align = "start",
    filter,
    noResults,
    category = $bindable(),
    defaultCategory = null,
    onCategoryChange,
    filterLabel = "Category",
    resultsLabel = "Results: {count}",
    link,
    class: className,
    ...rest
  }: PortfolioProps = $props();

  // The category chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => category, (next) => (category = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const itemLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const categories = $derived(filter?.categories ?? []);

  // What is chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialCategory = defaultCategory;
  // A category narrows the list only while the filter is shown.
  const chosen = $derived(
    filter
      ? resolveFilterId(categories, kept.current !== undefined ? kept.current : initialCategory)
      : null,
  );
  // Each project with its place in the whole list, which its key falls back on.
  const shown = $derived(
    filterPortfolio(
      items.map((item, index) => ({ item, index, categories: item.categories })),
      chosen,
    ),
  );

  function chooseCategory(next: string | null) {
    if (next === chosen) return;
    kept.current = next;
    onCategoryChange?.(next);
  }

  // The Tabs' value: still the block's to decide, so a category the caller
  // holds stays chosen whatever is pressed.
  const tab = heldValue<string | number>(
    () => selected,
    (next) => chooseCategory(filterTabId(categories, next ?? FILTER_ALL)),
  );

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  let announcement = $state("");
  // svelte-ignore state_referenced_locally
  let lastChosen = chosen;
  $effect(() => {
    const said = filterCountLabel(resultsLabel, shown.length);
    if (lastChosen === chosen) return;
    lastChosen = chosen;
    announcement = said;
  });

  // The filter's first tab shows every category. Categories go by position.
  const selected = $derived(filterTabValue(categories, chosen));
</script>

{#snippet list()}
  {#if shown.length > 0}
    <ul class={blockPortfolioListStyles({ variant, columns })}>
      {#each shown as { item, index } (item.id ?? index)}
        <li class="block-portfolio__item">
          <BlockEntry
            layout="stacked"
            level={itemLevel}
            image={item.image}
            tags={item.tags}
            tagsFirst={false}
            title={item.title}
            text={item.description}
            link={item}
            render={link}
          />
        </li>
      {/each}
    </ul>
  {:else if noResults}
    <div class="block-portfolio__empty">{@render noResults()}</div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockPortfolioStyles({ variant, align, aspectRatio }), className)}
>
  <div class="block-portfolio__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-portfolio__body">
      {#if filter != null}
        <!-- Tabs takes no accessible name, so the group names the filter. Only
             the chosen tab's panel holds the list: the others are hidden, and
             stay empty. -->
        <div class="block-portfolio__filter" role="group" aria-label={filterLabel}>
          <Tabs
            class="block-portfolio__tabs"
            bind:value={tab.get, tab.set}
            tabs={[
              { value: FILTER_ALL, label: filter.allLabel },
              ...categories.map((entry, index) => ({ value: String(index), label: entry.label })),
            ].map((tab) => ({ ...tab, content: tab.value === selected ? list : "" }))}
          />
        </div>
        <p class="block-portfolio__status" role="status">{announcement}</p>
      {:else}
        {@render list()}
      {/if}
    </div>
  </div>
</Section>
