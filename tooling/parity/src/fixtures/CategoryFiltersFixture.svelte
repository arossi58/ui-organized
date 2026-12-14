<script lang="ts">
  import { CategoryFilters } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The accordion's chevrons, the checkboxes' ticks and the chips' remove
  // buttons are glyphs, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<!--
  A case that gives `value` is a caller that holds the filters and doesn't move
  them. In Svelte the prop is bindable, so holding it is a binding whose setter
  ignores what is written: React's controlled prop with no handler.
-->
{#if "value" in props}
  <CategoryFilters
    {...props as any}
    {...slotProps(slots)}
    bind:value={() => props.value, () => {}}
  />
{:else}
  <CategoryFilters {...props as any} {...slotProps(slots)} />
{/if}
