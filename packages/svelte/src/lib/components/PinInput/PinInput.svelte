<script lang="ts">
  import { PinInput as ArkPinInput } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { pinInputStyles } from "@ui-organized/core";
  import FieldError from "../FieldError/FieldError.svelte";
  import PinInputCells from "./PinInputCells.svelte";
  import type { PinInputProps } from "./PinInput.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/PinInput/PinInput.css";
  import { onMount, untrack } from "svelte";
  import { trackFocusModality } from "@ui-organized/core/focus-modality";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  // Text fields read pointer vs keyboard for a quiet focus state on click.
  onMount(() => trackFocusModality());

  const DEFAULT_LENGTH = 4;

  let {
    label,
    helperText,
    error,
    length = DEFAULT_LENGTH,
    size,
    variant,
    value = $bindable(),
    defaultValue,
    onValueChange,
    onValueComplete,
    type = "numeric",
    mask,
    otp,
    placeholder,
    blurOnComplete,
    required,
    disabled,
    readOnly,
    name,
    class: className,
  }: PinInputProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? "";
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  // The machine models the value as one string per cell; the public API is the
  // whole code as a single string. Same boundary coercion `Select` does for
  // `string ↔ string[]`, for the same reason: the array is an implementation
  // detail of the parts, not something a caller should have to assemble.
  function toCells(code: string | undefined, count: number): string[] | undefined {
    if (code == null) return undefined;
    return Array.from({ length: count }, (_, i) => code[i] ?? "");
  }

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
</script>

<ArkPinInput.Root
  bind:ref={resetRoot}
  class={clsx(pinInputStyles({ size, variant }), className)}
  count={length}
  value={toCells(kept.current, length)}
  defaultValue={toCells(defaultValue, length)}
  onValueChange={(details) => {
    const next = details.value.join("");
    kept.current = next;
    onValueChange?.(next);
  }}
  onValueComplete={onValueComplete && ((details) => onValueComplete(details.value.join("")))}
  {type}
  {mask}
  {otp}
  {placeholder}
  {blurOnComplete}
  invalid={isInvalid}
  {required}
  {disabled}
  {readOnly}
  {name}
>
  {#if label}
    <ArkPinInput.Label class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </ArkPinInput.Label>
  {/if}
  <!-- zag names the group by the label part whether or not one is rendered. -->
  <PinInputCells {length} labelled={!!label} {readOnly} />
  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <ArkPinInput.HiddenInput />
</ArkPinInput.Root>
