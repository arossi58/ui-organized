<script lang="ts">
  import { ProductGrid } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityProduct } from "../../browser/fixtures/blockProductGrid.js";
  // The rating's stars and the Select's chevron are glyphs, resolved through
  // the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();

  // A product's `actions` is the `item-actions` slot's text: the block calls
  // the snippet only for the products that have it.
  const productActions = itemSlot<ParityProduct>("actions");
</script>

<!--
  A case that gives `sortValue` is a caller that holds the order and doesn't
  move it. In Svelte the prop is bindable, so holding it is a binding whose
  setter ignores what is written: React's controlled prop with no handler.
-->
{#if "sortValue" in props}
  <ProductGrid
    {...props as any}
    {...slotProps(slots)}
    {productActions}
    bind:sortValue={() => props.sortValue, () => {}}
  />
{:else}
  <ProductGrid {...props as any} {...slotProps(slots)} {productActions} />
{/if}
