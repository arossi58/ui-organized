<!--
  A centred column of at most `width`, with a gutter. Blocks inside it lay out
  against its width. A Section already has one; use this for content outside a
  section, or a narrower column inside one. A Container inside another (or inside
  a Section) adds no gutter of its own. React's Container renders the same markup.
-->
<script lang="ts">
  import { blockContainerStyles, cx } from "@ui-organized/blocks-core";
  import type { ContainerProps } from "../../types.js";

  let { width = "lg", as = "div", class: className, children, ...rest }: ContainerProps = $props();
</script>

<svelte:element this={as} {...rest} class={cx(blockContainerStyles({ width }), className)}>
  {@render children?.()}
</svelte:element>
