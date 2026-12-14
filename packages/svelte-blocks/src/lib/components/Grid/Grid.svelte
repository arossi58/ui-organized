<!--
  Equal columns that step up with the Section or Container around it. Outside one
  there is no width to respond to, so it stays a single column. React's Grid
  renders the same markup.
-->
<script lang="ts">
  import { blockGridStyles, cx } from "@ui-organized/blocks-core";
  import type { GridProps } from "../../types.js";

  let {
    columns = 3,
    gap = "md",
    as = "div",
    class: className,
    children,
    ...rest
  }: GridProps = $props();
</script>

<svelte:element this={as} {...rest} class={cx(blockGridStyles({ columns, gap }), className)}>
  {@render children?.()}
</svelte:element>
