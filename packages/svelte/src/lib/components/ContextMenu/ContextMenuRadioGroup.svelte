<script lang="ts">
  import { Menu as ArkMenu } from "@ark-ui/svelte";
  import type { ContextMenuRadioGroupProps } from "./ContextMenu.types.js";
  import { keptValue } from "../../internal/kept.svelte.js";

  let { value = $bindable(), onValueChange, children }: ContextMenuRadioGroupProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));
</script>

<ArkMenu.RadioItemGroup
  value={kept.current}
  onValueChange={(details) => {
    kept.current = details.value;
    onValueChange?.(details.value);
  }}
>
  {@render children?.()}
</ArkMenu.RadioItemGroup>
