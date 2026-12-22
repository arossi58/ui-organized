<!-- Root — owns open state, drag and resize. Wrap a trigger and content. -->
<script lang="ts">
  import { FloatingPanel as ArkFloatingPanel } from "@ark-ui/svelte";
  import type { FloatingPanelProps } from "./FloatingPanel.types.js";
  import "@ui-organized/core/components/FloatingPanel/FloatingPanel.css";
  import { keptValue } from "../../internal/kept.svelte.js";

  let {
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    draggable,
    resizable,
    defaultSize,
    minSize,
    maxSize,
    defaultPosition,
    strategy,
    children,
  }: FloatingPanelProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => open, (next) => (open = next));
</script>

<ArkFloatingPanel.Root
  bind:open={kept.get, kept.set}
  {defaultOpen}
  onOpenChange={(details) => {
    kept.current = details.open;
    onOpenChange?.(details.open);
  }}
  {draggable}
  {resizable}
  {defaultSize}
  {minSize}
  {maxSize}
  {defaultPosition}
  {strategy}
>
  {@render children?.()}
</ArkFloatingPanel.Root>
