<script lang="ts">
  import { Awards } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityAwardItem } from "../../browser/fixtures/blockAwards.js";
  // No icons of its own; the stub set is registered as every block fixture's is.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each item keeps its `logo`, which marks it as having one; `itemLogo` draws
  // it as the `item-logo` slot.
  let {
    slots,
    items,
    ...props
  }: { slots?: ParitySlots; items: ParityAwardItem[] } & Record<string, any> = $props();
</script>

<Awards {...props as any} {...slotProps(slots)} {items} itemLogo={itemSlot<ParityAwardItem>("logo")} />
