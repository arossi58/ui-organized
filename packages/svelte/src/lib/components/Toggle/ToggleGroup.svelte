<!-- Joins a set of `<Toggle>` buttons into one single- or multi-select control. -->
<script lang="ts">
  import { ToggleGroup as ArkToggleGroup } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import type { ToggleGroupProps } from "./Toggle.types.js";
  import "@ui-organized/core/components/Toggle/Toggle.css";
  import { keptValue } from "../../internal/kept.svelte.js";

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    multiple,
    disabled,
    orientation,
    class: className,
    children,
    ...rest
  }: ToggleGroupProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));
</script>

<ArkToggleGroup.Root
  bind:value={kept.get, kept.set}
  {defaultValue}
  onValueChange={(details) => {
    kept.current = details.value;
    onValueChange?.(details.value);
  }}
  {multiple}
  {disabled}
  {orientation}
  class={clsx("toggle-group", className)}
  {...rest}
>
  {@render children?.()}
</ArkToggleGroup.Root>
