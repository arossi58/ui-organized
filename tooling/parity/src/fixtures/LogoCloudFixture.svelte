<script lang="ts">
  import { LogoCloud } from "@ui-organized/svelte-blocks";
  import type { ParityLogo } from "../../browser/fixtures/blockInteractive.js";
  // The marquee's pause button is a glyph, drawn from the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot } from "./svelteBlockSlots.js";
  // Each logo keeps its `logo`, which `itemLogo` draws as the `item-logo`
  // slot: on every logo, and in every copy a marquee draws. With `asData` there
  // is no `itemLogo`, and the block draws the string itself.
  let {
    logos,
    asData,
    ...props
  }: { logos: ParityLogo[]; asData?: boolean } & Record<string, any> = $props();
</script>

<LogoCloud
  {...props as any}
  {logos}
  itemLogo={asData ? undefined : itemSlot<ParityLogo>("logo")}
/>
