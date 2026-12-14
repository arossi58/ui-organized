<!--
  The library's SectionHeader at its marketing size, with the title's text in a
  `<span id>` that names the block's section, as React's blocks give theirs.

  Its markup is SectionHeader's (`size="lg"`), written out here because the
  Svelte SectionHeader takes its title as a string, so it can't hold the span.
  blocks.test.ts renders the library's SectionHeader beside it and fails on any
  difference but the span. Once SectionHeader takes a title snippet, compose it
  instead. The classes are core's `sectionHeaderStyles` and
  `SECTION_HEADER_TEXT_CLASS.lg`, which a block can't import: a port depends on
  blocks-core and its own library only.
-->
<script lang="ts">
  import { cx } from "@ui-organized/blocks-core";
  import type { BlockHeaderProps } from "./types.js";

  let {
    titleId,
    title,
    eyebrow,
    description,
    actions,
    align = "start",
    headingLevel = 2,
  }: BlockHeaderProps = $props();
</script>

<div class={cx("section-header section-header--lg", align === "center" && "section-header--center")}>
  <div class="section-header__heading">
    {#if eyebrow}
      <p class="section-header__eyebrow text-strong-body-large">{eyebrow}</p>
    {/if}
    <svelte:element this={`h${headingLevel}`} class="section-header__title text-strong-display-medium">
      <span id={titleId}>{title}</span>
    </svelte:element>
    {#if description}
      <p class="section-header__description text-default-body-large">{description}</p>
    {/if}
  </div>
  {#if actions}
    <div class="section-header__actions">{@render actions()}</div>
  {/if}
</div>
