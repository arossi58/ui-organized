<script lang="ts">
  import { ActivityFeed } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The items' icons are names, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` and `activatable` are the fixture's to read, never the block's:
  // see blockActivityFeed.ts.
  let {
    slots,
    activatable,
    ...props
  }: { slots?: ParitySlots; activatable?: boolean } & Record<string, any> = $props();
  // An item-activate callback that does nothing, so an item with no `href` is a button.
  const onItemActivate = () => {};
</script>

<ActivityFeed
  {...props as any}
  {...slotProps(slots)}
  onItemActivate={activatable ? onItemActivate : undefined}
/>
