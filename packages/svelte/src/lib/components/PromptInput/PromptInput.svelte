<!-- A chat composer. React's PromptInput renders the same markup. -->
<script lang="ts">
  import { onMount } from "svelte";
  import { clsx } from "clsx";
  import {
    PROMPT_INPUT_DEFAULTS,
    canSubmitPrompt,
    isPromptBusy,
    isPromptSubmitKey,
    pressFocusesPrompt,
    promptInputStyles,
  } from "@ui-organized/core";
  import { autosize, type Autosize } from "@ui-organized/core/chat";
  import { trackFocusModality } from "@ui-organized/core/focus-modality";
  import Button from "../Button/Button.svelte";
  import { glyph } from "../../icons/glyph.js";
  import type { PromptInputProps } from "./PromptInput.types.js";
  import "@ui-organized/core/components/PromptInput/PromptInput.css";
  import { keptValue } from "../../internal/kept.svelte.js";

  let {
    value = $bindable(),
    onValueChange,
    onSubmit,
    onStop,
    status = "ready",
    label = PROMPT_INPUT_DEFAULTS.label,
    placeholder,
    name,
    maxRows,
    submitLabel = PROMPT_INPUT_DEFAULTS.submitLabel,
    stopLabel = PROMPT_INPUT_DEFAULTS.stopLabel,
    disabled = false,
    attachments,
    tools,
    class: className,
    onmousedown,
    ...rest
  }: PromptInputProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo
  // it. No `""` default on the prop: Svelte would hand that back in place of a
  // missing value, and the draft would be lost all the same.
  const kept = keptValue(() => value, (next) => (value = next));
  const text = $derived(kept.current ?? "");

  const SEND = glyph("arrow-up");
  const STOP = glyph("stop");
  let textarea: HTMLTextAreaElement;
  let sizer: Autosize | null = null;

  const busy = $derived(isPromptBusy(status));
  // Nothing to send: the button looks disabled, but with `aria-disabled` rather
  // than `disabled`, so a reader on Stop keeps their focus when the reply ends
  // and it turns back into an empty Send. `submit` ignores the press.
  const empty = $derived(!disabled && !busy && !canSubmitPrompt(text, status));

  // Text fields read pointer vs keyboard for a quiet focus state on click.
  onMount(() => trackFocusModality());

  onMount(() => {
    sizer = autosize(textarea);
    return () => {
      sizer?.destroy();
      sizer = null;
    };
  });

  // A value set from code (cleared after sending, or bound) fires no `input`
  // event: measure it once it's in the DOM.
  $effect(() => {
    void text;
    void maxRows;
    sizer?.update();
  });

  function setValue(next: string) {
    kept.current = next;
    onValueChange?.(next);
  }

  function submit() {
    if (!canSubmitPrompt(text, status, disabled)) return;
    onSubmit?.(text);
    setValue("");
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!isPromptSubmitKey(event)) return;
    // Enter never adds a line here, even when there's nothing it can send.
    event.preventDefault();
    submit();
  }

  function handleMouseDown(event: MouseEvent & { currentTarget: EventTarget & HTMLFormElement }) {
    onmousedown?.(event);
    if (event.defaultPrevented || disabled || !pressFocusesPrompt(event.target)) return;
    event.preventDefault();
    textarea.focus();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    submit();
  }
</script>

<form
  class={clsx(promptInputStyles(), className)}
  data-status={status}
  data-disabled={disabled || undefined}
  style:--prompt-input-max-rows={maxRows}
  onsubmit={handleSubmit}
  onmousedown={handleMouseDown}
  {...rest}
>
  {#if attachments}
    <div class="prompt-input__attachments">{@render attachments()}</div>
  {/if}
  <textarea
    bind:this={textarea}
    class="prompt-input__textarea"
    aria-label={label}
    {placeholder}
    {name}
    rows="1"
    enterkeyhint="send"
    {disabled}
    value={text}
    oninput={(event) => setValue(event.currentTarget.value)}
    onkeydown={handleKeyDown}
  ></textarea>
  <div class="prompt-input__footer">
    {#if tools}
      <div class="prompt-input__tools">{@render tools()}</div>
    {/if}
    <!-- One button that changes role, so focus stays on it when sending turns it into Stop. -->
    <Button
      class="prompt-input__submit"
      type={busy ? "button" : "submit"}
      size="sm"
      icon={busy ? STOP : SEND}
      aria-label={busy ? stopLabel : submitLabel}
      {disabled}
      aria-disabled={empty || undefined}
      data-disabled={empty || undefined}
      onclick={busy ? onStop : undefined}
    />
  </div>
</form>
