<script lang="ts">
  import { Switch as ArkSwitch } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { OMIT_ARIA } from "@ui-organized/core";
  import type { SwitchProps } from "./Switch.types.js";
  import "@ui-organized/core/components/Switch/Switch.css";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { untrack } from "svelte";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  let {
    checked = $bindable(),
    defaultChecked,
    onCheckedChange,
    label,
    disabled,
    required,
    name,
    id,
    class: className,
    "aria-label": ariaLabel,
  }: SwitchProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => checked, (next) => (checked = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => checked ?? defaultChecked);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? false;
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onCheckedChange?.(next);
    },
  );
</script>

<!--
  Ark's Switch.Root *is* the <label>, so the wrapper element and the interactive
  root are one and the same.

  `checked` is bindable so `bind:checked` works the way a Svelte consumer
  expects, and `onCheckedChange` is kept alongside it so the API still matches
  the React package. Ark hands the callback a details object; it is unwrapped
  here so the facade's signature is `(checked: boolean)` in both libraries.
-->
<ArkSwitch.Root
  bind:ref={resetRoot}
  class={clsx("switch", className)}
  bind:checked={kept.get, kept.set}
  {defaultChecked}
  onCheckedChange={(details) => {
    kept.current = details.checked;
    onCheckedChange?.(details.checked);
  }}
  {disabled}
  {required}
  {name}
  {id}
>
  <ArkSwitch.Control class="switch__track">
    <ArkSwitch.Thumb class="switch__thumb" />
  </ArkSwitch.Control>
  {#if label}
    <ArkSwitch.Label class="switch__label text-default-body-large">{label}</ArkSwitch.Label>
  {/if}
  <!--
    Without a `label` the Label part isn't rendered, so Ark's `aria-labelledby`
    would point at nothing — and a dangling IDREF outranks `aria-label`.
  -->
  <ArkSwitch.HiddenInput
    aria-labelledby={label ? undefined : OMIT_ARIA}
    aria-label={label ? undefined : ariaLabel}
  />
</ArkSwitch.Root>
