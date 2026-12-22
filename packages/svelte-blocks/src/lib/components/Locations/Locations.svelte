<!--
  The places a business can be found: a card each, with its address, its
  details and a link, beside or under a map the caller supplies.

  The places are a list, each named by a heading one level below the
  section's, with its address in an `<address>`. The map's frame is a group
  named by `mapLabel`. When `selectable`, each name is a toggle button
  (`aria-pressed`) that says which place the map should show; the block marks
  that place and leaves moving the map to the caller. React's Locations
  renders the same markup.
-->
<script lang="ts">
  import { Card, DescriptionList, DescriptionListItem } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockLocationsStyles,
    cx,
    locationKey,
    locationsColumns,
    locationsGridded,
    resolveLocation,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { LocationsProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    locations,
    layout = "split",
    mapPosition = "end",
    map,
    selectable = false,
    selected = $bindable(),
    defaultSelected = null,
    onLocationActivate,
    mapLabel = "Map",
    align = "start",
    link,
    class: className,
    ...rest
  }: LocationsProps = $props();

  // The location chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => selected, (next) => (selected = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const nameLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const hasMap = $derived(map != null);
  const mapFirst = $derived(layout === "stacked" || mapPosition === "start");

  // The place selected before any is given or pressed: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultSelected;
  const chosen = $derived(
    selectable
      ? resolveLocation(locations, kept.current !== undefined ? kept.current : initial)
      : null,
  );

  // No toggle-off: a press of the selected place keeps it, and still reports.
  function activate(id: string) {
    kept.current = id;
    onLocationActivate?.(id);
  }
</script>

{#snippet frame()}
  {#if map}
    <div class="block-locations__map" role="group" aria-label={mapLabel}>{@render map()}</div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockLocationsStyles({ layout, mapPosition, align, map: hasMap }), className)}
>
  <div class="block-locations__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-locations__body">
      {#if mapFirst}{@render frame()}{/if}
      <ul
        class={cx(
          locationsGridded(layout, hasMap) &&
            blockGridStyles({ columns: locationsColumns(locations.length), gap: "md" }),
          "block-locations__list",
        )}
      >
        {#each locations as location, index (location.id ?? index)}
          {@const id = locationKey(location)}
          {@const isSelected = chosen === id}
          <li class={cx("block-location", isSelected && "block-location--selected")}>
            <Card padding="none" class="block-location__card">
              <div class="block-location__body">
                <svelte:element
                  this={`h${nameLevel}`}
                  class="block-location__name text-strong-heading-small"
                >
                  {#if selectable}
                    <button
                      type="button"
                      class="block-location__select"
                      aria-pressed={isSelected ? "true" : "false"}
                      onclick={() => activate(id)}
                    >
                      {location.name}
                    </button>
                  {:else}
                    {location.name}
                  {/if}
                </svelte:element>
                {#if location.address != null && location.address.length > 0}
                  <address class="block-location__address text-default-body-medium">
                    {#each location.address as line, index (index)}
                      <span class="block-location__line">{line}</span>
                    {/each}
                  </address>
                {/if}
                {#if location.details != null && location.details.length > 0}
                  <DescriptionList size="sm" class="block-location__details">
                    {#each location.details as detail, index (index)}
                      <DescriptionListItem term={detail.label}>
                        {#if detail.href != null}
                          <a class="block-location__detail-link" href={detail.href}>
                            {detail.value}
                          </a>
                        {:else}
                          {detail.value}
                        {/if}
                      </DescriptionListItem>
                    {/each}
                  </DescriptionList>
                {/if}
                {#if location.action != null}
                  <div class="block-location__action">
                    <BlockLinkButton link={location.action} render={link} intent="link" />
                  </div>
                {/if}
              </div>
            </Card>
          </li>
        {/each}
      </ul>
      {#if !mapFirst}{@render frame()}{/if}
    </div>
  </div>
</Section>
