<!--
  Closes the popover when activated. Pass `asChild` to project a custom element.

  Named by its content: Ark's `aria-label="close"` is dropped when the content
  names the control (any text, or a labelled icon), and kept as "Close" when it
  names nothing (an icon alone). See `closeTriggerLabel`.
-->
<script lang="ts">
  import { Popover as ArkPopover } from "@ark-ui/svelte";
  import { closeTriggerLabel } from "@ui-organized/core";
  import { watchContentName } from "@ui-organized/core/content-name";
  import type { PopoverCloseProps } from "./Popover.types.js";

  let { asChild: project, children, ...rest }: PopoverCloseProps = $props();

  // Read from the DOM rather than from `children`: a snippet's text is not
  // visible from here, and it may sit in a projected element.
  let ref = $state<Element | null>(null);
  let contentName = $state<string | null>(null);
  $effect(() => (ref ? watchContentName(ref, (name) => (contentName = name)) : undefined));
  const label = $derived(closeTriggerLabel(contentName));
</script>

{#if project}
  <ArkPopover.CloseTrigger bind:ref {...label} {...rest}>
    {#snippet asChild(props)}
      {@render project(props)}
    {/snippet}
  </ArkPopover.CloseTrigger>
{:else}
  <ArkPopover.CloseTrigger bind:ref {...label} {...rest}>
    {@render children?.()}
  </ArkPopover.CloseTrigger>
{/if}
