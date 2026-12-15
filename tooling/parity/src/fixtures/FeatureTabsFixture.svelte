<script lang="ts">
  import { FeatureTabs } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityFeatureTabsItem } from "../../browser/fixtures/blockFeatureTabs.js";
  // The labels' icons are names, and the Accordion's chevrons glyphs, drawn from the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each item keeps its `media`, which marks it as having one; `itemMedia` draws
  // it as the `item-media` slot.
  let {
    slots,
    items,
    ...props
  }: { slots?: ParitySlots; items: ParityFeatureTabsItem[] } & Record<string, any> = $props();
</script>

<FeatureTabs {...props as any} {...slotProps(slots)} {items} itemMedia={itemSlot<ParityFeatureTabsItem>("media")} />
