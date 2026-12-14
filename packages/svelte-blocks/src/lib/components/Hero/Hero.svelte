<!--
  The top of a page: its title, a badge, a lead, the main actions and a picture
  of the product.

  The text comes first in the document at every alignment, so the title is the
  first thing a screen reader meets. React's Hero renders the same markup.
-->
<script lang="ts">
  import { blockHeroStyles, cx } from "@ui-organized/blocks-core";
  import Section from "../Section/Section.svelte";
  import type { HeroProps } from "../../types.js";

  let {
    title,
    description,
    badge,
    actions,
    media,
    align = "center",
    headingLevel = 1,
    padding = "lg",
    class: className,
    children,
    ...rest
  }: HeroProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
</script>

<Section
  aria-labelledby={named ? undefined : titleId}
  {padding}
  {...rest}
  class={cx(blockHeroStyles({ align }), className)}
>
  <div class="block-hero__layout">
    <div class="block-hero__body">
      <div class="block-hero__heading">
        {#if badge != null}
          <div class="block-hero__badge">{@render badge()}</div>
        {/if}
        <svelte:element
          this={`h${headingLevel}`}
          id={titleId}
          class="block-hero__title text-strong-display-medium"
        >
          {title}
        </svelte:element>
        {#if description != null}
          <p class="block-hero__description text-default-body-large">{description}</p>
        {/if}
      </div>
      {#if actions != null}
        <div class="block-hero__actions">{@render actions()}</div>
      {/if}
      {#if children != null}
        <div class="block-hero__content">{@render children()}</div>
      {/if}
    </div>
    {#if media != null}
      <div class="block-hero__media">{@render media()}</div>
    {/if}
  </div>
</Section>
