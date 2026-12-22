<script lang="ts">
  import { Field } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { textAreaFieldStyles } from "@ui-organized/core";
  import FieldError from "../FieldError/FieldError.svelte";
  import type { TextAreaProps } from "./TextArea.types.js";
  // Shares the Input field surface/state styling; TextArea.css layers on the
  // multi-line specifics (min-height, resize).
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/Input/Input.css";
  import "@ui-organized/core/components/TextArea/TextArea.css";
  import { onMount } from "svelte";
  import { trackFocusModality } from "@ui-organized/core/focus-modality";
  import { keptValue } from "../../internal/kept.svelte.js";

  // Text fields read pointer vs keyboard for a quiet focus state on click.
  onMount(() => trackFocusModality());

  let {
    label,
    helperText,
    error,
    size,
    resize = "both",
    required,
    class: className,
    value = $bindable(),
    ...textareaProps
  }: TextAreaProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
</script>

<Field.Root class={clsx(textAreaFieldStyles({ size }), className)} invalid={isInvalid}>
  {#if label}
    <Field.Label class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </Field.Label>
  {/if}
  <Field.Textarea
    class="field__control textarea-field__control"
    {required}
    data-resize={resize}
    bind:value={kept.get, kept.set}
    {...textareaProps}
  >
    <!-- A real <textarea>, so the server writes the value as the element's
         text. Ark's own renders through a dynamic element, where a value is
         an attribute a textarea ignores until the page hydrates. -->
    {#snippet asChild(props)}
      {@const { value: current, ...rest } = props() as Record<string, unknown>}
      <textarea {...rest} value={(current as string | undefined) ?? ""}></textarea>
    {/snippet}
  </Field.Textarea>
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
