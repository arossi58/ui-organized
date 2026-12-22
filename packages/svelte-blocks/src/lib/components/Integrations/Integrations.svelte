<!--
  The products something connects to, in tiles or cards, with a category
  filter and a search box to narrow them.

  The integrations are a list. In `grid`, a tile with an action is one link
  named by the integration's name; in `cards`, each name is a heading one level
  below the section's, and the action is the card's link. After the filter or
  the search changes, a polite live region says how many are left. React's
  Integrations renders the same markup.
-->
<script lang="ts" generics="Item extends IntegrationItem">
  import { Card, FeaturedIcon, SearchInput, SegmentedControl } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockIntegrationsStyles,
    cx,
    integrationMatches,
    integrationsColumns,
    integrationsResultsLabel,
    resolveIntegrationsCategory,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { IntegrationItem, IntegrationsProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  /** The filter's first option, which shows every category. Categories go by position. */
  const ALL = "all";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    columns,
    align = "start",
    filter,
    search,
    noResults,
    category = $bindable(),
    defaultCategory = null,
    onCategoryChange,
    query = $bindable(),
    defaultQuery = "",
    onQueryChange,
    resultsLabel = "Results: {count}",
    filterLabel = "Category",
    itemLogo,
    link,
    class: className,
    ...rest
  }: IntegrationsProps<Item> = $props();

  // The category and search chosen, kept past a change to a spread caller's props.
  const keptCategory = keptValue(() => category, (next) => (category = next));
  const keptQuery = keptValue(() => query, (next) => (query = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const itemLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const cols = $derived(integrationsColumns(variant, columns));
  const categories = $derived(filter?.categories ?? []);

  // What is chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialCategory = defaultCategory;
  // svelte-ignore state_referenced_locally
  const initialQuery = defaultQuery;
  // Each narrows the list only while its control is shown.
  const chosen = $derived(
    filter
      ? resolveIntegrationsCategory(
          categories,
          keptCategory.current !== undefined ? keptCategory.current : initialCategory,
        )
      : null,
  );
  const searched = $derived(search ? (keptQuery.current ?? initialQuery) : "");

  const shown = $derived(
    items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) =>
        integrationMatches(item, { category: chosen, query: searched }, categories),
      ),
  );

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

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  let announcement = $state("");
  const narrowedBy = $derived(`${chosen ?? ""}\n${searched}`);
  // svelte-ignore state_referenced_locally
  let lastNarrowedBy = narrowedBy;
  $effect(() => {
    const said = integrationsResultsLabel(resultsLabel, shown.length);
    if (lastNarrowedBy === narrowedBy) return;
    lastNarrowedBy = narrowedBy;
    announcement = said;
  });

  const controls = $derived(filter != null || search != null);
</script>

<!-- The logo, or the icon in a FeaturedIcon. Decorative: the name beside it names it. -->
{#snippet mark(item: Item, index: number)}
  {#if item.logo != null && itemLogo}
    <span class="block-integration__logo" aria-hidden="true">{@render itemLogo(item, index)}</span>
  {:else if item.icon != null}
    <span class="block-integration__logo" aria-hidden="true">
      <FeaturedIcon icon={item.icon} size="lg" />
    </span>
  {/if}
{/snippet}

{#snippet tileContent(item: Item, index: number)}
  {@render mark(item, index)}
  <span class="block-integration__name text-emphasis-body-medium">{item.name}</span>
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockIntegrationsStyles({ variant, align }), className)}
>
  <div class="block-integrations__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-integrations__body">
      {#if controls}
        <div class="block-integrations__controls">
          {#if filter != null}
            <div class="block-integrations__filter">
              <SegmentedControl
                aria-label={filterLabel}
                items={[
                  { value: ALL, label: filter.allLabel },
                  ...categories.map((entry, index) => ({
                    value: String(index),
                    label: entry.label,
                  })),
                ]}
                value={chosen == null
                  ? ALL
                  : String(categories.findIndex((entry) => entry.id === chosen))}
                onValueChange={(next) =>
                  chooseCategory(next === ALL ? null : (categories[Number(next)]?.id ?? null))}
              />
            </div>
          {/if}
          {#if search != null}
            <div class="block-integrations__search">
              <SearchInput
                aria-label={search.label ?? "Search"}
                placeholder={search.placeholder}
                value={searched}
                oninput={(event) => changeQuery(event.currentTarget.value)}
              />
            </div>
          {/if}
        </div>
        <p class="block-integrations__status" role="status">{announcement}</p>
      {/if}
      {#if shown.length > 0}
        <ul
          class={variant === "cards"
            ? cx(blockGridStyles({ columns: cols, gap: "md" }), "block-integrations__list")
            : cx("block-integrations__list", `block-integrations__list--cols-${cols}`)}
        >
          {#each shown as { item, index } (item.id ?? index)}
            <li class="block-integration">
              {#if variant === "cards"}
                <!-- A card: the logo and name, the description, then the action as a link. -->
                <Card padding="none" class="block-integration__card">
                  <div class="block-integration__header">
                    {@render mark(item, index)}
                    <svelte:element
                      this={`h${itemLevel}`}
                      class="block-integration__name text-strong-heading-small"
                    >
                      {item.name}
                    </svelte:element>
                  </div>
                  {#if item.description != null}
                    <p class="block-integration__description text-default-body-medium">
                      {item.description}
                    </p>
                  {/if}
                  {#if item.action != null}
                    <div class="block-integration__action">
                      <BlockLinkButton link={item.action} render={link} intent="link" />
                    </div>
                  {/if}
                </Card>
              {:else if item.action != null}
                <!-- A tile: the logo over the name, and the whole tile the action's link. -->
                <BlockLinkButton link={item.action} render={link} class="block-integration__tile">
                  {@render tileContent(item, index)}
                </BlockLinkButton>
              {:else}
                <div class="block-integration__tile">{@render tileContent(item, index)}</div>
              {/if}
            </li>
          {/each}
        </ul>
      {:else if noResults != null}
        <div class="block-integrations__empty">{@render noResults()}</div>
      {/if}
    </div>
  </div>
</Section>
