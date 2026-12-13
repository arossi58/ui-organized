<!--
  A heading and its content beside a piece of media: the feature, about and
  sign-up sections of a marketing page.

  Text first in the document whatever `mediaPosition` says, except `top`, so a
  screen reader meets the heading before the picture it describes. React's
  SplitSection renders the same markup.
-->
<script lang="ts">
  import { blockSplitStyles, cx } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { SplitSectionProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel,
    media,
    mediaPosition = "end",
    align = "center",
    class: className,
    children,
    ...rest
  }: SplitSectionProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
</script>

{#snippet mediaColumn()}
  <div class="block-split__media">{@render media?.()}</div>
{/snippet}

<Section
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockSplitStyles({ mediaPosition, align }), className)}
>
  <div class="block-split__layout">
    {#if mediaPosition === "top"}
      {@render mediaColumn()}
    {/if}
    <div class="block-split__body">
      <BlockHeader {titleId} {eyebrow} {title} {description} {headingLevel} />
      <!-- Under the text, not beside the title as SectionHeader puts them: a
           half-width column has no room for both on one line. -->
      {#if actions != null}
        <div class="block-split__actions">{@render actions()}</div>
      {/if}
      {#if children != null}
        <div class="block-split__content">{@render children()}</div>
      {/if}
    </div>
    {#if mediaPosition !== "top"}
      {@render mediaColumn()}
    {/if}
  </div>
</Section>
