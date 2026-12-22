<!-- Sheet root — an edge-anchored panel built on the Dialog primitive. -->
<script lang="ts">
  import { Dialog as ArkDialog } from "@ark-ui/svelte";
  import type { SheetProps } from "./Sheet.types.js";
  // Reuses the Dialog chrome (backdrop, title/description/footer/close).
  import "@ui-organized/core/components/Dialog/Dialog.css";
  import "@ui-organized/core/components/Sheet/Sheet.css";
  import { keptValue } from "../../internal/kept.svelte.js";

  let { open = $bindable(), defaultOpen, onOpenChange, modal, children }: SheetProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => open, (next) => (open = next));
</script>

<ArkDialog.Root
  bind:open={kept.get, kept.set}
  {defaultOpen}
  onOpenChange={(details) => {
    kept.current = details.open;
    onOpenChange?.(details.open);
  }}
  {modal}
>
  {@render children?.()}
</ArkDialog.Root>
