<!--
  A heading over a grid of features: plain text, cards, or a bento of cards of
  different sizes.

  The features are a list, so a screen reader announces how many there are, and
  each title is a heading one level below the section's. React's FeatureGrid
  renders the same markup.
-->
<script lang="ts" generics="Item extends FeatureItem">
  import { Card, FeaturedIcon } from "@ui-organized/svelte";
  import {
    blockFeatureGridStyles,
    blockGridStyles,
    cx,
    featureSpanClass,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { FeatureGridProps, FeatureItem } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    columns = 3,
    variant = "plain",
    align = "start",
    footer,
    itemMedia,
    link,
    class: className,
    ...rest
  }: FeatureGridProps<Item> = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const itemLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const carded = $derived(variant !== "plain");
</script>

{#snippet content(item: Item, index: number)}
  {#if item.media != null && itemMedia}
    <div class="block-feature__media">{@render itemMedia(item, index)}</div>
  {/if}
  <div class="block-feature__body">
    {#if item.icon != null}
      <div class="block-feature__icon"><FeaturedIcon icon={item.icon} size="lg" /></div>
    {/if}
    <svelte:element this={`h${itemLevel}`} class="block-feature__title text-strong-heading-small">
      {item.title}
    </svelte:element>
    {#if item.description != null}
      <p class="block-feature__description text-default-body-medium">{item.description}</p>
    {/if}
    {#if item.action != null}
      <div class="block-feature__action">
        <BlockLinkButton link={item.action} render={link} intent="link" />
      </div>
    {/if}
  </div>
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockFeatureGridStyles({ variant, align }), className)}
>
  <div class="block-feature-grid__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <ul
      class={cx(
        blockGridStyles({ columns, gap: carded ? "md" : "lg" }),
        "block-feature-grid__list",
      )}
    >
      {#each items as item, index (item.id ?? index)}
        <li class={cx("block-feature", variant === "bento" && featureSpanClass(item.span, columns))}>
          {#if carded}
            <Card padding="none" class="block-feature__card">{@render content(item, index)}</Card>
          {:else}
            {@render content(item, index)}
          {/if}
        </li>
      {/each}
    </ul>
    {#if footer != null}
      <div class="block-feature-grid__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
