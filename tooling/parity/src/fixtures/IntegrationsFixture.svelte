<script lang="ts">
  import { Integrations } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityIntegrationItem } from "../../browser/fixtures/blockIntegrations.js";
  // The items' icons are names, and the search box's glyphs drawn from the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each item keeps its `logo`, which marks it as having one; `itemLogo` draws
  // it as the `item-logo` slot.
  let {
    slots,
    items,
    ...props
  }: { slots?: ParitySlots; items: ParityIntegrationItem[] } & Record<string, any> = $props();
</script>

<Integrations {...props as any} {...slotProps(slots)} {items} itemLogo={itemSlot<ParityIntegrationItem>("logo")} />
