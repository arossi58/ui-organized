<script lang="ts">
  import { onDestroy } from "svelte";
  import { clsx } from "clsx";
  import { CONTROL_ICON_SIZE, clipboardStyles, clipboardTriggerLabel } from "@ui-organized/core";
  import { createCopyStatus } from "@ui-organized/core/clipboard";
  import Button from "../Button/Button.svelte";
  import Icon from "../Icon/Icon.svelte";
  import type { ClipboardProps } from "./Clipboard.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/Clipboard/Clipboard.css";
  import { glyph } from "../../icons/glyph.js";

  let {
    value,
    label,
    helperText,
    variant = "input",
    size = "md",
    copyLabel = "Copy",
    copiedLabel = "Copied",
    timeout,
    onStatusChange,
    onCopyError,
    class: className,
  }: ClipboardProps = $props();

  /*
   * The copy is this component's own, not Ark's Clipboard machine: that machine
   * enters its copied state on every press without waiting for the write, so a
   * refused copy read "Copied" and its rejection went unhandled. See
   * `@ui-organized/core/clipboard`. The markup is still Ark's, part for part.
   */
  const uid = $props.id();
  const id = `clip:${uid}`;
  let copied = $state(false);
  const status = createCopyStatus((next) => (copied = next));
  onDestroy(() => status.destroy());

  const callbacks = () => ({ timeout, onStatusChange, onCopyError });
  // Started from the press itself: the clipboard needs its user activation.
  const copy = (event: MouseEvent) =>
    void status.copy(value, callbacks(), (event.currentTarget as Element).ownerDocument);

  const iconSize = $derived(CONTROL_ICON_SIZE[size]);
  // zag's `data-*` spelling: present and empty when true, absent when false.
  const flag = $derived(copied ? "" : undefined);
</script>

<div
  data-scope="clipboard"
  data-part="root"
  {id}
  class={clsx(clipboardStyles({ size, variant }), className)}
  data-copied={flag}
>
  {#if label}
    <label
      data-scope="clipboard"
      data-part="label"
      for="{id}:input"
      id="{id}:label"
      class="field__label"
      data-copied={flag}
    >
      {label}
    </label>
  {/if}
  <div data-scope="clipboard" data-part="control" class="clipboard__control" data-copied={flag}>
    {#if variant === "input"}
      <!-- Focusing the value box selects it, so a keyboard user can copy it. -->
      <input
        data-scope="clipboard"
        data-part="input"
        readonly
        data-readonly="true"
        id="{id}:input"
        class="clipboard__input"
        {value}
        data-copied={flag}
        onfocus={(event) => event.currentTarget.select()}
        oncopy={() => status.copied(callbacks())}
      />
    {/if}
    <!-- The trigger *is* the library Button, so it inherits every interactive token. -->
    <Button
      intent="secondary"
      {size}
      type="button"
      data-scope="clipboard"
      data-part="trigger"
      aria-label={clipboardTriggerLabel(copied, copyLabel, copiedLabel)}
      data-copied={flag}
      onclick={copy}
    >
      <!--
        Both the glyph and the word swap, each in its own indicator, as Ark
        renders them; `.clipboard__indicator` selects the glyph alone.
      -->
      <div data-scope="clipboard" data-part="indicator" class="clipboard__indicator">
        <Icon name={glyph(copied ? "check" : "copy")} size={iconSize} />
      </div>
      <div data-scope="clipboard" data-part="indicator">{copied ? copiedLabel : copyLabel}</div>
    </Button>
  </div>
  {#if helperText}
    <span class="field__description">{helperText}</span>
  {/if}
</div>
