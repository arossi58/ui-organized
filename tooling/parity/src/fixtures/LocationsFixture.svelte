<script lang="ts">
  import { Locations } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // No icons of its own; the stub set is registered as every block fixture's is.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<!--
  A case that gives `selected` is a caller that holds the selection and doesn't
  move it. In Svelte the prop is bindable, and a value only handed down is one
  the block may still write over, so holding it is a binding whose setter
  ignores what is written: React's controlled prop with no handler.
-->
{#if "selected" in props}
  <Locations
    {...props as any}
    {...slotProps(slots)}
    bind:selected={() => props.selected, () => {}}
  />
{:else}
  <Locations {...props as any} {...slotProps(slots)} />
{/if}
