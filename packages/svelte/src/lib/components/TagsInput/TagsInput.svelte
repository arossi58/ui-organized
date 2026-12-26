<script lang="ts">
  import { TagsInput as ArkTagsInput } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { tagsInputStyles } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import type { TagsInputProps } from "./TagsInput.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/TagsInput/TagsInput.css";
  import { glyph } from "../../icons/glyph.js";
  import { onMount, untrack } from "svelte";
  import { trackFocusModality } from "@ui-organized/core/focus-modality";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";
  import { reportableInput } from "../../internal/reportableInput.js";

  // Text fields read pointer vs keyboard for a quiet focus state on click.
  onMount(() => trackFocusModality());

  /** Delete affordance inside a tag — always the small edge, at every control
   *  size, because it sits inside the chip rather than beside it. */
  const DELETE_ICON_SIZE = 12;

  let {
    label,
    helperText,
    error,
    value = $bindable(),
    defaultValue,
    onValueChange,
    placeholder,
    size,
    max,
    editable,
    delimiter,
    addOnPaste,
    required,
    disabled,
    readOnly,
    name,
    formValue = "text",
    class: className,
  }: TagsInputProps = $props();

  const hiddenInput = reportableInput("tags-input", '[data-part="input"]');

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? [];
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
</script>

<ArkTagsInput.Root
  bind:ref={resetRoot}
  class={clsx(tagsInputStyles({ size }), className)}
  value={kept.current}
  {defaultValue}
  onValueChange={(details) => {
    kept.current = details.value;
    onValueChange?.(details.value);
  }}
  {max}
  {editable}
  {delimiter}
  {addOnPaste}
  invalid={isInvalid}
  {required}
  {disabled}
  {readOnly}
  name={formValue === "data" ? undefined : name}
>
  {#if label}
    <ArkTagsInput.Label class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </ArkTagsInput.Label>
  {/if}
  <ArkTagsInput.Control class="tags-input__control">
    <!--
      The tags are machine state, not children, so the list is read back from the
      context rather than mapped over the `value` prop — that keeps in-place
      editing (ItemInput) working on the machine's copy. The Svelte context part
      hands the api over as an accessor, hence `api()`.
    -->
    <ArkTagsInput.Context>
      {#snippet render(api)}
        {#each api().value as tag, index (`${tag}-${index}`)}
          <ArkTagsInput.Item {index} value={tag}>
            <ArkTagsInput.ItemPreview class="tags-input__tag">
              <ArkTagsInput.ItemText class="tags-input__tag-label">{tag}</ArkTagsInput.ItemText>
              <ArkTagsInput.ItemDeleteTrigger class="tags-input__tag-delete">
                <Icon name={glyph("close")} size={DELETE_ICON_SIZE} />
              </ArkTagsInput.ItemDeleteTrigger>
            </ArkTagsInput.ItemPreview>
            <ArkTagsInput.ItemInput class="tags-input__tag-input" />
          </ArkTagsInput.Item>
        {/each}
      {/snippet}
    </ArkTagsInput.Context>
    <ArkTagsInput.Input class="tags-input__entry" {placeholder} />
  </ArkTagsInput.Control>
  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <!--
    Ark's input carries `required`. Visually hidden rather than `hidden`, so an
    empty required one can be reported, with focus moving on to the field. With
    `formValue="data"` it has no name, and each tag is its own entry instead.
  -->
  <ArkTagsInput.HiddenInput {...hiddenInput} />
  {#if formValue === "data" && name}
    <ArkTagsInput.Context>
      {#snippet render(api)}
        {#each api().value as tag, index (`${tag}-${index}`)}
          <input type="hidden" {name} value={tag} {disabled} />
        {/each}
      {/snippet}
    </ArkTagsInput.Context>
  {/if}
</ArkTagsInput.Root>
