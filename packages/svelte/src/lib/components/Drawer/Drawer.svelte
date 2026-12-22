<!-- Drawer root: a panel along the bottom edge, dismissed by swiping it down. -->
<script lang="ts">
  import { Drawer as ArkDrawer } from "@ark-ui/svelte";
  import type { DrawerProps } from "./Drawer.types.js";
  // Reuses the Dialog chrome (title, description, footer, close).
  import "@ui-organized/core/components/Dialog/Dialog.css";
  import "@ui-organized/core/components/Drawer/Drawer.css";
  import { keptValue } from "../../internal/kept.svelte.js";

  let { open = $bindable(), defaultOpen, onOpenChange, modal, children }: DrawerProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => open, (next) => (open = next));
</script>

<ArkDrawer.Root
  bind:open={kept.get, kept.set}
  {defaultOpen}
  onOpenChange={(details) => {
    kept.current = details.open;
    onOpenChange?.(details.open);
  }}
  {modal}
>
  {@render children?.()}
</ArkDrawer.Root>
