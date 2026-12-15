<script lang="ts">
  import { Timeline } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityTimelineItem } from "../../browser/fixtures/blockTimeline.js";
  // The entries' icons are names, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each item keeps its `media`, which marks it as having one; `itemMedia` draws
  // it as the `item-media` slot.
  let {
    slots,
    items,
    ...props
  }: { slots?: ParitySlots; items: ParityTimelineItem[] } & Record<string, any> = $props();
</script>

<Timeline {...props as any} {...slotProps(slots)} {items} itemMedia={itemSlot<ParityTimelineItem>("media")} />
