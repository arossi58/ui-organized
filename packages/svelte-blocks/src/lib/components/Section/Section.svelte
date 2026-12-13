<!--
  A full-width band with a surface and a centred column. Every block is one, and
  anything a block doesn't cover goes in one. Its inner column is a Container, so
  a Grid inside it responds to the section's width, not the window's. React's
  Section renders the same markup.
-->
<script lang="ts">
  import {
    BLOCK_SECTION_INNER_CLASS,
    blockContainerStyles,
    blockSectionStyles,
    blockToneAttributes,
    cx,
  } from "@ui-organized/blocks-core";
  import type { SectionProps } from "../../types.js";

  let {
    tone = "default",
    padding = "md",
    width = "lg",
    as = "section",
    class: className,
    children,
    ...rest
  }: SectionProps = $props();
</script>

<svelte:element
  this={as}
  {...rest}
  {...blockToneAttributes(tone)}
  class={cx(blockSectionStyles({ tone, padding }), className)}
>
  <div class={cx(blockContainerStyles({ width }), BLOCK_SECTION_INNER_CLASS)}>
    {@render children?.()}
  </div>
</svelte:element>
