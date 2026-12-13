<!--
  A band that asks the reader to do one thing: a heading, and the actions or the
  form that do it.

  The heading comes first in the document at every alignment, so a screen reader
  hears what is asked before the button that does it. React's CallToAction
  renders the same markup.
-->
<script lang="ts">
  import { blockCallToActionStyles, cx } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { CallToActionProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    form,
    media,
    headingLevel = 2,
    align = "center",
    variant = "plain",
    class: className,
    ...rest
  }: CallToActionProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
</script>

<Section
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockCallToActionStyles({ variant, align }), className)}
>
  <div class="block-cta__panel">
    <div class="block-cta__layout">
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {headingLevel} />
      {#if form != null || actions != null}
        <div class="block-cta__aside">
          {#if form != null}
            <div class="block-cta__form">{@render form()}</div>
          {/if}
          {#if actions != null}
            <div class="block-cta__actions">{@render actions()}</div>
          {/if}
        </div>
      {/if}
    </div>
    {#if media != null}
      <div class="block-cta__media">{@render media()}</div>
    {/if}
  </div>
</Section>
