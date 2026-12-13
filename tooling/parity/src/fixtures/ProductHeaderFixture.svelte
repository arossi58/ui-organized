<script lang="ts">
  import { ProductHeader } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The carousel's arrows, the quantity's steppers and the Select's chevron
  // are glyphs, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();

  // A case that gives `selection` or `quantity` is a caller that holds it and
  // doesn't move it. In Svelte each is bindable, so holding one is a binding
  // whose setter ignores what is written: React's controlled prop with no
  // handler. A case that gives neither leaves the block its own.
  let ownSelection = $state<Record<string, string> | undefined>();
  let ownQuantity = $state<number | undefined>();
</script>

<ProductHeader
  {...props as any}
  {...slotProps(slots)}
  bind:selection={
    () => ("selection" in props ? props.selection : ownSelection),
    (next) => {
      if (!("selection" in props)) ownSelection = next;
    }
  }
  bind:quantity={
    () => ("quantity" in props ? props.quantity : ownQuantity),
    (next) => {
      if (!("quantity" in props)) ownQuantity = next;
    }
  }
/>
