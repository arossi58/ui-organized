<script lang="ts">
  import { Field as ArkField } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import type { FieldControlProps } from "./Field.types.js";
  import { keptValue } from "../../internal/kept.svelte.js";

  let { class: className, value = $bindable(), ...rest }: FieldControlProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));
</script>

<ArkField.Input class={clsx("field__control", className)} bind:value={kept.get, kept.set} {...rest} />
