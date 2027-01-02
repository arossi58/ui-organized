<script lang="ts">
  import { NumberInput, Field, useLocaleContext } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    CONTROL_ICON_SIZE,
    createNumberFieldText,
    numberFieldStyles,
    numberFormValue,
    numberText,
  } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import NumberFieldInput from "./NumberFieldInput.svelte";
  import type { NumberFieldProps } from "./NumberField.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/NumberField/NumberField.css";
  import { glyph } from "../../icons/glyph.js";
  import { onMount, untrack } from "svelte";
  import { trackFocusModality } from "@ui-organized/core/focus-modality";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  // Text fields read pointer vs keyboard for a quiet focus state on click.
  onMount(() => trackFocusModality());

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    min,
    max,
    step,
    format,
    placeholder,
    label,
    helperText,
    error,
    size = "md",
    disabled,
    readOnly,
    required,
    name,
    formValue = "text",
    id,
    class: className,
  }: NumberFieldProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? null;
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  // The label sits on the Field, the input inside Ark's NumberInput — two
  // machines that would otherwise mint unrelated ids, leaving the label pointing
  // at nothing. Handing NumberInput the id the label uses is what ties them
  // together. React uses useId() here; this is Svelte's equivalent.
  const generatedId = $props.id();
  const fieldId = $derived(id ?? generatedId);

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);

  // Ark reads the value as text typed in the field's locale and format, the
  // locale zag takes from the nearest LocaleProvider. So it is written that way.
  const localeContext = useLocaleContext();
  const locale = $derived(localeContext().locale);
  const controlledText = createNumberFieldText();
</script>

<Field.Root
  class={clsx(numberFieldStyles({ size }), className)}
  invalid={isInvalid}
  {disabled}
>
  {#if label}
    <Field.Label for={fieldId} class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </Field.Label>
  {/if}
  <!--
    Ark takes the value as a string and reports it as both, so the numeric facade
    is translated at the boundary: an empty string is the empty value, which the
    React package spells `null` and so does this one.
  -->
  <NumberInput.Root
    bind:ref={resetRoot}
    ids={{ input: fieldId }}
    value={kept.current === undefined ? undefined : controlledText.text(kept.current, locale, format)}
    defaultValue={defaultValue != null ? numberText(defaultValue, locale, format) : undefined}
    onValueChange={(details) => {
      controlledText.report(details.value, details.valueAsNumber, locale, format);
      const next = details.value === "" ? null : details.valueAsNumber;
      kept.current = next;
      onValueChange?.(next);
    }}
    {min}
    {max}
    {step}
    formatOptions={format}
    {disabled}
    {readOnly}
    {required}
    name={formValue === "data" ? undefined : name}
  >
    <NumberInput.Control class="number-field__group">
      <NumberInput.DecrementTrigger class="number-field__stepper" aria-label="Decrease">
        <Icon name={glyph("minus")} size={CONTROL_ICON_SIZE[size]} />
      </NumberInput.DecrementTrigger>
      <NumberFieldInput class="field__control number-field__input" {placeholder} />
      <NumberInput.IncrementTrigger class="number-field__stepper" aria-label="Increase">
        <Icon name={glyph("plus")} size={CONTROL_ICON_SIZE[size]} />
      </NumberInput.IncrementTrigger>
    </NumberInput.Control>
    <!-- The field keeps `required`; the number goes in its own entry. -->
    {#if formValue === "data" && name}
      <NumberInput.Context>
        {#snippet render(api)}
          <input type="hidden" {name} value={numberFormValue(api().valueAsNumber)} {disabled} />
        {/snippet}
      </NumberInput.Context>
    {/if}
  </NumberInput.Root>
  {#if helperText && !isInvalid}
    <Field.HelperText class="field__description">{helperText}</Field.HelperText>
  {/if}
  {#if isInvalid && errorMessage}
    <Field.ErrorText>
      {#snippet asChild(props)}
        <FieldError {...props()} message={errorMessage} />
      {/snippet}
    </Field.ErrorText>
  {/if}
</Field.Root>
