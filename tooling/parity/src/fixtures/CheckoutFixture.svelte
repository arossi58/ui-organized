<script lang="ts">
  import { Checkout } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { CheckoutCaseSection } from "../../browser/fixtures/blockCheckout.js";
  // The Select's and the Alert's glyphs resolve through the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` and `respond` are the fixture's to read, never the block's: see
  // blockMarketing.ts and blockCheckout.ts.
  let {
    slots,
    respond,
    status,
    ...props
  }: {
    slots?: ParitySlots;
    respond?: "submitting" | "error";
    status?: string;
  } & Record<string, any> = $props();

  // A section's `content` is the `item-content` slot's text: the block calls
  // the snippet only for the sections that have it.
  const sectionContent = itemSlot<CheckoutCaseSection>("content");

  // A `respond` case is a caller that answers a submit with that status.
  let answered = $state<"submitting" | "error" | undefined>();
  const onCheckoutSubmit = () => {
    answered = respond;
  };
</script>

<!--
  A case that gives `values` is a caller that holds them and doesn't move them.
  In Svelte the prop is bindable, so holding it is a binding whose setter
  ignores what is written: React's controlled prop with no handler.
-->
{#if "values" in props}
  <Checkout
    {...props as any}
    {...slotProps(slots)}
    {sectionContent}
    status={answered ?? status}
    onCheckoutSubmit={respond ? onCheckoutSubmit : undefined}
    bind:values={() => props.values, () => {}}
  />
{:else}
  <Checkout
    {...props as any}
    {...slotProps(slots)}
    {sectionContent}
    status={answered ?? status}
    onCheckoutSubmit={respond ? onCheckoutSubmit : undefined}
  />
{/if}
