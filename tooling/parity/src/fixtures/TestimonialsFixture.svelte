<script lang="ts">
  import { Testimonials } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityTestimonial } from "../../browser/fixtures/blockInteractive.js";
  // The stars, the carousel's arrows and the marquee's button are glyphs,
  // drawn from the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each item keeps its `logo`, which marks it as having one; `itemLogo` draws
  // it as the `item-logo` slot.
  let {
    slots,
    items,
    ...props
  }: { slots?: ParitySlots; items: ParityTestimonial[] } & Record<string, any> = $props();
</script>

<Testimonials
  {...props as any}
  {...slotProps(slots)}
  {items}
  itemLogo={itemSlot<ParityTestimonial>("logo")}
/>
