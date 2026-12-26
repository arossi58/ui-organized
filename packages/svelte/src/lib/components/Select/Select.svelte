<script lang="ts" generics="M extends boolean = false">
  import { Field, Select as ArkSelect, Portal, createListCollection } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { CONTROL_ICON_SIZE, selectFieldStyles, OMIT_ARIA } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import SelectTrigger from "./SelectTrigger.svelte";
  import SelectTags from "./SelectTags.svelte";
  import MultiValueText from "./MultiValueText.svelte";
  import type { SelectProps } from "./Select.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/Select/Select.css";
  import { glyph } from "../../icons/glyph.js";
  import { untrack } from "svelte";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  let {
    multiple,
    options,
    value = $bindable(),
    defaultValue,
    onValueChange,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    placeholder,
    label,
    helperText,
    error,
    size,
    variant,
    disabled,
    name,
    required,
    class: className,
    portalContainer,
    clearLabel = "Clear all",
  }: SelectProps<M> = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo them.
  const kept = keptValue(() => value, (next) => (value = next));
  const keptOpen = keptValue(() => open, (next) => (open = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = (start ?? (multiple ? [] : "")) as typeof value;
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      (onValueChange as ((v: typeof next) => void) | undefined)?.(next);
    },
  );

  let box = $state<HTMLElement | null>(null);

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
  const iconSize = $derived(CONTROL_ICON_SIZE[size ?? "md"]);

  // The ghost variant shows no label. It still renders one — visually hidden —
  // because Ark names the trigger, the listbox and the hidden <select> after the
  // Label part, and an `aria-label` on the trigger alone can neither replace a
  // dangling reference nor reach the other two.
  const isGhost = $derived(variant === "ghost");

  // Ark drives the dropdown off a collection rather than children; build it from
  // the `options` array (label -> display text, value -> form value).
  const collection = $derived(
    createListCollection({
      items: options,
      itemToValue: (item) => item.value,
      itemToString: (item) => item.label,
      isItemDisabled: (item) => !!item.disabled,
    }),
  );
</script>

<Field.Root
  class={clsx(selectFieldStyles({ size, variant }), className)}
  invalid={isInvalid}
  {disabled}
>
  <!--
    Ark Select.Root renders a wrapping <div>; `display:contents` keeps the label,
    trigger and helper as direct flex children of the field.
  -->
  <!--
    `open` is passed as a plain prop rather than bound: Ark's Select.Root does
    not declare it bindable the way Popover and Dialog do. The local state is
    kept in step through onOpenChange instead, so `bind:open` still works on
    *this* component.
  -->
  <ArkSelect.Root
    bind:ref={resetRoot}
    class="select-field__control"
    {collection}
    {multiple}
    value={multiple ? (kept.current as string[] | undefined) : kept.current != null ? (kept.current === "" ? [] : [kept.current as string]) : undefined}
    defaultValue={multiple
      ? (defaultValue as string[] | undefined)
      : defaultValue != null
        ? [defaultValue as string]
        : undefined}
    onValueChange={(details) => {
      if (multiple) {
        kept.current = details.value as typeof value;
        (onValueChange as ((v: string[]) => void) | undefined)?.(details.value);
        return;
      }
      const next = details.value[0];
      if (next != null) {
        kept.current = next as typeof value;
        (onValueChange as ((v: string) => void) | undefined)?.(next);
      }
    }}
    onInteractOutside={(event) => {
      // A click on a tag's remove button is inside the field, not outside the
      // list: it must not close what is being chosen from.
      if (multiple && box?.contains(event.target as Node)) event.preventDefault();
    }}
    open={keptOpen.current}
    {defaultOpen}
    onOpenChange={(details) => {
      keptOpen.current = details.open;
      onOpenChange?.(details.open);
    }}
    invalid={isInvalid}
    {disabled}
    {name}
    {required}
    positioning={{ placement: "bottom-start", gutter: 4, strategy: "fixed" }}
  >
    {#if label}
      <ArkSelect.Label class={isGhost ? "select-field__label--hidden" : "field__label"}>
        {label}
        {#if required && !isGhost}<span class="field__required" aria-hidden="true"></span>{/if}
      </ArkSelect.Label>
    {/if}
    {#if multiple}
      <ArkSelect.Control class="select-field__box" bind:ref={box}>
        <SelectTrigger hasLabel={!!label}>
          {#snippet children()}
            <MultiValueText {placeholder} />
          {/snippet}
        </SelectTrigger>
        <SelectTags {options} />
        <ArkSelect.ClearTrigger class="select-field__clear" aria-label={clearLabel}>
          <Icon name={glyph("close")} size={16} />
        </ArkSelect.ClearTrigger>
        <ArkSelect.Indicator class="select-field__icon">
          <Icon name={glyph("chevron-down")} size={iconSize} />
        </ArkSelect.Indicator>
      </ArkSelect.Control>
    {:else}
      <SelectTrigger hasLabel={!!label}>
        {#snippet children()}
          <ArkSelect.ValueText class="select-field__value" {placeholder} />
          <ArkSelect.Indicator class="select-field__icon">
            <Icon name={glyph("chevron-down")} size={iconSize} />
          </ArkSelect.Indicator>
        {/snippet}
      </SelectTrigger>
    {/if}
    <Portal container={portalContainer ?? undefined}>
      <ArkSelect.Positioner class="select-positioner">
        <ArkSelect.Content
          class={clsx("select-popup", isGhost && "select-popup--ghost")}
          aria-labelledby={label ? undefined : OMIT_ARIA}
        >
          <!--
            Items sit directly in Content: with the default composite select,
            Content *is* the listbox, and Select.List is a second labelled
            wrapper meant for the non-composite mode. Between the listbox and its
            options it counts as a child that isn't an option, which a listbox
            may not have.
          -->
          {#each options as opt (opt.value)}
            <ArkSelect.Item item={opt} class="select-popup__item text-default-body-large">
              <ArkSelect.ItemText>{opt.label}</ArkSelect.ItemText>
              <ArkSelect.ItemIndicator class="select-popup__item-indicator">
                <Icon name={glyph("check")} size={iconSize} />
              </ArkSelect.ItemIndicator>
            </ArkSelect.Item>
          {/each}
        </ArkSelect.Content>
      </ArkSelect.Positioner>
    </Portal>
    <!--
      Ark Svelte's HiddenSelect does not read the Field context, where Ark
      React's adds `aria-describedby: field?.ariaDescribedby`; passed in by hand,
      as Combobox does for its input.
    -->
    <Field.Context>
      {#snippet render(field)}
        <ArkSelect.HiddenSelect
          aria-labelledby={label ? undefined : OMIT_ARIA}
          aria-describedby={field()?.ariaDescribedby}
        />
      {/snippet}
    </Field.Context>
  </ArkSelect.Root>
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
