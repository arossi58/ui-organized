<script lang="ts">
  import { FeatureGrid } from "@ui-organized/svelte-blocks";
  import type { ParityFeatureItem, ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The items' icons are names, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each item keeps its `media`, which marks it as having media; `itemMedia`
  // draws it as the `item-media` slot.
  let {
    slots,
    items,
    ...props
  }: { slots?: ParitySlots; items: ParityFeatureItem[] } & Record<string, any> = $props();
</script>

<FeatureGrid
  {...props as any}
  {...slotProps(slots)}
  {items}
  itemMedia={itemSlot<ParityFeatureItem>("media")}
/>
