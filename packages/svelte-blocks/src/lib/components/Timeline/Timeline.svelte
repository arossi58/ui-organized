<!--
  A heading over what happened when: an ordered list of dated entries along a
  line, down the page or across it.

  Each entry's date is a `<time>`, machine-readable when given a `dateTime`,
  and its title a heading one level below the section's. A horizontal
  timeline that runs past the column's edge scrolls sideways in a group a
  keyboard can focus. With `reveal`, entries fade in as they scroll into view,
  but only once the page's script has run, never one already on screen, and
  never for a reader who prefers reduced motion. React's Timeline renders the
  same markup.
-->
<script lang="ts" generics="Item extends TimelineItem">
  import { FeaturedIcon } from "@ui-organized/svelte";
  import { blockTimelineStyles, cx, observeTimelineReveal } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { TimelineItem, TimelineProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    orientation = "vertical",
    alternate = false,
    reveal = false,
    align = "start",
    label = "Timeline",
    itemMedia,
    class: className,
    ...rest
  }: TimelineProps<Item> = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const itemLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);

  // Hidden only after mount, so the server's markup and the first render show
  // every entry: an effect never runs on the server. Rerun when the entries
  // change, so a new one is watched too; what was seen stays seen.
  let listEl = $state<HTMLOListElement>();
  const entries = $derived(items.map((item) => item.id ?? item.title).join("\u0000"));
  $effect(() => {
    void entries;
    if (!reveal || !listEl) return;
    return observeTimelineReveal(listEl);
  });
</script>

{#snippet list()}
  <ol bind:this={listEl} class="block-timeline__list">
    {#each items as item, index (item.id ?? index)}
      <li class="block-timeline__entry">
        <div class="block-timeline__marker">
          {#if item.icon != null}
            <FeaturedIcon icon={item.icon} size="sm" />
          {:else}
            <span class="block-timeline__dot"></span>
          {/if}
        </div>
        <div class="block-timeline__body">
          <time class="block-timeline__date text-emphasis-body-small" datetime={item.dateTime}>
            {item.date}
          </time>
          <svelte:element
            this={`h${itemLevel}`}
            class="block-timeline__title text-strong-heading-small"
          >
            {item.title}
          </svelte:element>
          {#if item.description != null}
            <p class="block-timeline__description text-default-body-medium">{item.description}</p>
          {/if}
          {#if item.media != null && itemMedia}
            <div class="block-timeline__media">{@render itemMedia(item, index)}</div>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockTimelineStyles({ orientation, alternate, align }), className)}
>
  <div class="block-timeline__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if orientation === "horizontal"}
      <!-- Focusable, so a keyboard can scroll a row wider than the column
           (axe's scrollable-region-focusable). A group, not a region: the
           section is already a region of the same name. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="block-timeline__scroller"
        role="group"
        tabindex="0"
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-label={hasTitle ? undefined : label}
      >
        {@render list()}
      </div>
    {:else}
      {@render list()}
    {/if}
  </div>
</Section>
