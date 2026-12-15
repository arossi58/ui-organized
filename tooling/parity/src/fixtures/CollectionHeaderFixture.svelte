<script lang="ts">
  import { CollectionHeader } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The search's icons are glyphs, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();

  // What the block chooses for itself when the case holds neither.
  let category = $state<string | null | undefined>();
  let query = $state<string | undefined>();
</script>

<!--
  A case that gives `category` or `query` is a caller that holds it and
  doesn't move it. In Svelte the props are bindable, and a value only handed
  down is one the block may still write over, so holding one is a binding
  whose setter ignores what is written: React's controlled prop with no
  handler. One the case doesn't give is bound to the fixture's own state,
  which starts unset, as a caller that passes nothing.
-->
<CollectionHeader
  {...props as any}
  {...slotProps(slots)}
  bind:category={
    () => ("category" in props ? props.category : category),
    (next) => {
      if (!("category" in props)) category = next;
    }
  }
  bind:query={
    () => ("query" in props ? props.query : query),
    (next) => {
      if (!("query" in props)) query = next;
    }
  }
/>
