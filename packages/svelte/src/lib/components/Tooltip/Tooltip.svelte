<!--
  Lightweight tooltip. Wrap a trigger and pass `content`.

  The trigger is `children` inside a button of the tooltip's own, or, with
  `asChild`, the caller's own element. React and Vue decide between the two by
  asking whether their child is a single element; a snippet is opaque, so here
  the caller says which by the snippet they pass. A development build warns when
  the button holds something interactive, which belongs in `asChild` (#209).
-->
<script lang="ts">
  import { Tooltip as ArkTooltip, Portal } from "@ark-ui/svelte";
  import { getTooltipDelays } from "./delays.svelte.js";
  import { toPlacement } from "../Popover/positioning.svelte.js";
  import type { TooltipProps } from "./Tooltip.types.js";
  import { warnNestedInteractive } from "./warnNestedInteractive.js";
  import "@ui-organized/core/components/Tooltip/Tooltip.css";
  import { keptValue } from "../../internal/kept.svelte.js";

  let {
    content,
    children,
    asChild: project,
    side = "top",
    align = "center",
    sideOffset = 6,
    delay,
    closeDelay,
    disabled,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    container,
  }: TooltipProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => open, (next) => (open = next));

  const shared = $derived(getTooltipDelays());

  // The tooltip's own button, read once it is in the document. Effects never
  // run on the server, so neither does the check.
  let wrapper = $state<HTMLElement | null>(null);
  $effect(() => {
    if (wrapper) warnNestedInteractive(wrapper);
  });
</script>

{#if disabled}
  {#if project}{@render project(() => ({}))}{:else}{@render children?.()}{/if}
{:else}
  <ArkTooltip.Root
    bind:open={kept.get, kept.set}
    {defaultOpen}
    onOpenChange={(details) => {
      kept.current = details.open;
      onOpenChange?.(details.open);
    }}
    openDelay={delay ?? shared.delay}
    closeDelay={closeDelay ?? shared.closeDelay}
    positioning={{ placement: toPlacement(side, align), gutter: sideOffset }}
  >
    {#if project}
      <!-- No class of the tooltip's: a projected element keeps its own look. -->
      <ArkTooltip.Trigger>
        {#snippet asChild(props)}{@render project(props)}{/snippet}
      </ArkTooltip.Trigger>
    {:else}
      <ArkTooltip.Trigger class="tooltip__trigger" bind:ref={wrapper}>
        {@render children?.()}
      </ArkTooltip.Trigger>
    {/if}
    <Portal container={container ?? undefined}>
      <ArkTooltip.Positioner class="tooltip__positioner">
        <ArkTooltip.Content class="tooltip__popup text-default-body-small">
          {#if typeof content === "string"}{content}{:else}{@render content()}{/if}
        </ArkTooltip.Content>
      </ArkTooltip.Positioner>
    </Portal>
  </ArkTooltip.Root>
{/if}
