<script lang="ts">
  import { SegmentGroup as ArkSegmentGroup } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { OMIT_ARIA, segmentedControlStyles } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import type { SegmentedControlProps } from "./SegmentedControl.types.js";
  import "@ui-organized/core/components/SegmentedControl/SegmentedControl.css";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { untrack } from "svelte";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  /** Leading icons render at 16px across every size. */
  const ICON_SIZE = 16;

  let {
    items,
    value = $bindable(),
    defaultValue,
    onValueChange,
    size = "md",
    disabled,
    name,
    class: className,
    "aria-label": ariaLabel,
  }: SegmentedControlProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue ?? items[0]?.value);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? "";
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  // Uncontrolled controls default to the first segment so the indicator has a
  // starting position; ignored when a controlled `value` is supplied.
  const resolvedDefault = $derived(
    kept.current == null ? (defaultValue ?? items[0]?.value) : undefined,
  );
</script>

<!--
  The control is named by `aria-label`; it renders no Label part, so Ark's
  `aria-labelledby` would point at an element that never exists — and a dangling
  IDREF outranks the label that is actually there.
-->
<ArkSegmentGroup.Root
  bind:ref={resetRoot}
  value={kept.current}
  defaultValue={resolvedDefault}
  onValueChange={(details) => {
    if (details.value != null) {
      kept.current = details.value;
      onValueChange?.(details.value);
    }
  }}
  {disabled}
  {name}
  orientation="horizontal"
  aria-label={ariaLabel}
  aria-labelledby={OMIT_ARIA}
  class={clsx(segmentedControlStyles({ size }), className)}
>
  <!-- Sliding highlight behind the selected segment. -->
  <ArkSegmentGroup.Indicator class="segmented__indicator" />
  {#each items as item (item.value)}
    <ArkSegmentGroup.Item value={item.value} disabled={item.disabled} class="segmented__item">
      {#if item.icon}
        <Icon name={item.icon} size={ICON_SIZE} class="segmented__item-icon" />
      {/if}
      <ArkSegmentGroup.ItemText class="segmented__item-text">
        {#if typeof item.label === "string"}{item.label}{:else}{@render item.label()}{/if}
      </ArkSegmentGroup.ItemText>
      <ArkSegmentGroup.ItemHiddenInput />
    </ArkSegmentGroup.Item>
  {/each}
</ArkSegmentGroup.Root>
