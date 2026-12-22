<script lang="ts">
  import { Menu as ArkMenu } from "@ark-ui/svelte";
  import type { MenuRadioGroupProps } from "./Menu.types.js";
  import { keptValue } from "../../internal/kept.svelte.js";

  let { value = $bindable(), onValueChange, children }: MenuRadioGroupProps = $props();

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
