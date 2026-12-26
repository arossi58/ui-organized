<script lang="ts">
  import { Checkbox as ArkCheckbox } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { OMIT_ARIA } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import type { CheckboxProps } from "./Checkbox.types.js";
  import "@ui-organized/core/components/Checkbox/Checkbox.css";
  import { glyph } from "../../icons/glyph.js";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { untrack } from "svelte";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  let {
    checked = $bindable(),
    defaultChecked,
    indeterminate,
    onCheckedChange,
    label,
    disabled,
    required,
    name,
    id,
    class: className,
    "aria-label": ariaLabel,
  }: CheckboxProps = $props();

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

  // Ark folds indeterminate into the checked value rather than taking it as a
  // separate prop, so the facade's boolean is translated at the boundary — and
  // back again in the callback, where only a true `true` counts as checked.
  const arkChecked = $derived(indeterminate ? "indeterminate" : kept.current);

  // Bound, not passed: Ark's root writes a click back into its own `checked`,
  // and a plain prop it has written stays written until the value passed in
  // changes. While `indeterminate` holds, `arkChecked` never does, so one click
  // left the box checked under a page that still said indeterminate (#308).
  // Bound, the write lands here and is dropped; the callback below keeps the
  // state, and the root reads `arkChecked` again, as React's does.
  const readChecked = () => arkChecked;
  const dropWrite = () => {};
</script>

<!-- Ark's Checkbox.Root *is* the <label>. -->
<ArkCheckbox.Root
  bind:ref={resetRoot}
  class={clsx("checkbox", disabled && "checkbox--disabled", className)}
  bind:checked={readChecked, dropWrite}
  {defaultChecked}
  onCheckedChange={(details) => {
    kept.current = details.checked === true;
    onCheckedChange?.(details.checked === true);
  }}
  {disabled}
  {required}
  {name}
  {id}
>
  <ArkCheckbox.Control class="checkbox__control">
    <ArkCheckbox.Indicator class="checkbox__indicator" {indeterminate}>
      {#if indeterminate}
        <span class="checkbox__indicator--indeterminate"></span>
      {:else}
        <Icon name={glyph("check")} size={16} class="checkbox__check" />
      {/if}
    </ArkCheckbox.Indicator>
  </ArkCheckbox.Control>
  {#if label}
    <ArkCheckbox.Label class="checkbox__label text-default-body-large">{label}</ArkCheckbox.Label>
  {/if}
  <!--
    Ark points the input at the Label part unconditionally. With no `label` there
    is no such element, so the reference dangles — and a dangling
    `aria-labelledby` outranks `aria-label`, leaving the box nameless.
  -->
  <ArkCheckbox.HiddenInput
    aria-labelledby={label ? undefined : OMIT_ARIA}
    aria-label={label ? undefined : ariaLabel}
  />
</ArkCheckbox.Root>
