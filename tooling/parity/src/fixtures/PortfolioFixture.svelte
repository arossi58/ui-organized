<script lang="ts">
  import { Portfolio } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // No icons of its own; the stub set is registered as every block fixture's is.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<!--
  A case that gives `category` is a caller that holds the choice and doesn't move
  it. In Svelte the prop is bindable, and a value only handed down is one the
  block may still write over, so holding it is a binding whose setter ignores
  what is written: React's controlled prop with no handler.
-->
{#if "category" in props}
  <Portfolio {...props as any} {...slotProps(slots)} bind:category={() => props.category, () => {}} />
{:else}
  <Portfolio {...props as any} {...slotProps(slots)} />
{/if}
