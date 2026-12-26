<!--
  A swatch trigger and a portalled picker surface.

  Label / helper / error chrome comes from the shared `.field` layout, so the
  control lines up with every other form field; the trigger and the popup are
  color-specific.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { ColorPicker as ArkColorPicker, Portal, parseColor } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    CONTROL_ICON_SIZE,
    CONTROL_TEXT_CLASS,
    INITIAL_NOTATION,
    MACHINE_FORMAT,
    colorPickerStyles,
    formatOklch,
    toParsableColor,
    type ColorNotation,
  } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import FormatInputs from "./FormatInputs.svelte";
  import { toRgba, type ColorLike } from "./channelFields.js";
  import type { ColorPickerProps } from "./ColorPicker.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/ColorPicker/ColorPicker.css";
  import { glyph } from "../../icons/glyph.js";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { formReset } from "../../internal/formReset.svelte.js";

  const DEFAULT_COLOR = "#000000";

  /**
   * Checkerboard cell size for the alpha grid.
   *
   * Passed explicitly rather than left to Ark's default so the number is visible
   * in the markup rather than hidden in the library. It stays a raw value: a
   * checker cell is a perceptual constant for reading transparency, not a brand
   * value that should shift with the spacing scale.
   */
  const TRANSPARENCY_CELL = "12px";

  let {
    label,
    helperText,
    error,
    value = $bindable(),
    defaultValue = DEFAULT_COLOR,
    onValueChange,
    onValueChangeEnd,
    // Defaulted, as in the React library. Left undefined the machine picks its
    // own format from the value, so a picker handed `hsl(...)` announced and
    // submitted in a notation the caller never asked for.
    format = "rgba",
    swatches,
    showEyeDropper = true,
    showFormatInputs = true,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    size = "md",
    variant,
    required,
    disabled,
    readOnly,
    name,
    container,
    class: className,
  }: ColorPickerProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo them.
  const kept = keptValue(() => value, (next) => (value = next));
  const keptOpen = keptValue(() => open, (next) => (open = next));

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
  const iconSize = $derived(CONTROL_ICON_SIZE[size]);

  /* Every string this component hands back goes through here, so a reader
     switching the fields to OKLCH cannot change the shape of what the consumer
     receives. `toString` covers the notations the color object knows; OKLCH is
     the one it does not. `hex` and `oklch` run on an rgba machine (#218). */
  const toEmitted = (color: ColorLike) =>
    format === "oklch" ? formatOklch(toRgba(color)) : color.toString(format);
  /** True when the machine's own value string is already the notation we emit. */
  const emitsMachineFormat = $derived(MACHINE_FORMAT[format] === format);

  /* The machine's value is a parsed `Color`, not a string — passing a string
     throws. Coerced in here and back out through `toEmitted`, the same boundary
     conversion `Select` does for `string ↔ string[]`.

     The value is held by `kept` (see `keptValue`), written on every change,
     bound or not, and comes straight back in. OKLCH, which the parser cannot
     read, is converted first (#218). Hex, which drops alpha, needs nothing:
     Ark's root writes the machine's own color over the one parsed here, after
     `onValueChange` returns, so a written-back string never reaches the
     machine. React and Vue have to hold that color themselves. */
  const colorValue = $derived(
    kept.current != null ? parseColor(toParsableColor(kept.current)) : undefined,
  );
  const colorDefault = $derived(parseColor(toParsableColor(defaultValue)));

  // A form reset brings back the starting color, the value at mount if
  // controlled, and reports it as an edit would (see formReset). Compared as
  // emitted, so the reset the machine has already done is not reported twice.
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      if (kept.current == null) return;
      const next = toEmitted(parseColor(toParsableColor(start)));
      if (toEmitted(parseColor(toParsableColor(kept.current))) === next) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  /* Which notation the picker's fields are showing. Local, because it is a way
     of reading the color rather than a property of it — see `format`. */
  let inputFormat = $state<ColorNotation>(
    /* Read once: which notation the fields *open* on. A later change to `format`
       must not yank the row out from under a reader who has switched it. */
    untrack(() => INITIAL_NOTATION[format]),
  );

  /**
   * A typed edit, which is a finished interaction: it reports an end as well as
   * a change — unlike a drag, which reports many changes and one end when the
   * pointer lifts. The change itself comes from the machine, which emits
   * `onValueChange` when `setValue` moves it.
   */
  function commitField(api: { setValue: (next: ColorLike) => void }, next: ColorLike) {
    api.setValue(next);
    onValueChangeEnd?.(toEmitted(next));
  }
</script>

<ArkColorPicker.Root
  bind:ref={resetRoot}
  class={clsx(colorPickerStyles({ size, variant }), className)}
  value={colorValue}
  defaultValue={colorDefault}
  onValueChange={(details) => {
    const text = toEmitted(details.value);
    kept.current = text;
    onValueChange?.(text);
  }}
  onValueChangeEnd={(details) => onValueChangeEnd?.(toEmitted(details.value))}
  format={MACHINE_FORMAT[format]}
  open={keptOpen.current}
  {defaultOpen}
  onOpenChange={(details) => {
    keptOpen.current = details.open;
    onOpenChange?.(details.open);
  }}
  invalid={isInvalid}
  {required}
  {disabled}
  {readOnly}
  name={emitsMachineFormat ? name : undefined}
  positioning={{ placement: "bottom-start", gutter: 4 }}
>
  {#if label}
    <ArkColorPicker.Label class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </ArkColorPicker.Label>
  {/if}

  <ArkColorPicker.Control class="color-picker__control">
    <ArkColorPicker.Trigger class={clsx(CONTROL_TEXT_CLASS[size], "color-picker__trigger")}>
      <span class="color-picker__swatch-well">
        <ArkColorPicker.TransparencyGrid size={TRANSPARENCY_CELL} class="color-picker__grid" />
        <ArkColorPicker.ValueSwatch class="color-picker__value-swatch" />
      </span>
      <!--
        The trigger reads the value in the notation this component emits, not
        the one the picker's fields happen to be showing, so it always matches
        the string `onValueChange` receives. Ark can render every notation but
        OKLCH, which needs its own text.
      -->
      {#if variant !== "swatch-only"}
        {#if format === "oklch"}
          <ArkColorPicker.Context>
            {#snippet render(api)}
              <ArkColorPicker.ValueText class="color-picker__value-text">
                {formatOklch(toRgba(api().value))}
              </ArkColorPicker.ValueText>
            {/snippet}
          </ArkColorPicker.Context>
        {:else}
          <ArkColorPicker.ValueText {format} class="color-picker__value-text" />
        {/if}
      {/if}
    </ArkColorPicker.Trigger>
  </ArkColorPicker.Control>

  <Portal container={container ?? undefined}>
    <!--
      The positioner class must stay a plain string literal — the
      overlay-stacking test scans for it, and a clsx() call here silently
      unregisters the layer. Conditional classes go on the popup.
    -->
    <ArkColorPicker.Positioner class="color-picker__positioner">
      <!--
        Ark gives the content role="dialog", which needs a name, and this popup
        has no title to take one from. Without this it reaches a screen reader
        as an unnamed dialog (axe aria-dialog-name).
      -->
      <ArkColorPicker.Content
        class="color-picker__popup"
        aria-label={label ? `${label} color picker` : "Color picker"}
      >
        <ArkColorPicker.Area class="color-picker__area">
          <ArkColorPicker.AreaBackground class="color-picker__area-bg" />
          <ArkColorPicker.AreaThumb class="color-picker__thumb" />
        </ArkColorPicker.Area>

        <div class="color-picker__sliders">
          <div class="color-picker__slider-row">
            <ArkColorPicker.ChannelSlider channel="hue" class="color-picker__channel-slider">
              <ArkColorPicker.ChannelSliderTrack class="color-picker__channel-track" />
              <ArkColorPicker.ChannelSliderThumb class="color-picker__thumb" />
            </ArkColorPicker.ChannelSlider>
            {#if showEyeDropper}
              <ArkColorPicker.EyeDropperTrigger class="color-picker__eyedropper">
                <Icon name={glyph("pipette")} size={iconSize} />
              </ArkColorPicker.EyeDropperTrigger>
            {/if}
          </div>

          <ArkColorPicker.ChannelSlider channel="alpha" class="color-picker__channel-slider">
            <ArkColorPicker.TransparencyGrid size={TRANSPARENCY_CELL} class="color-picker__grid" />
            <ArkColorPicker.ChannelSliderTrack class="color-picker__channel-track" />
            <ArkColorPicker.ChannelSliderThumb class="color-picker__thumb" />
          </ArkColorPicker.ChannelSlider>
        </div>

        {#if showFormatInputs}
          <ArkColorPicker.Context>
            {#snippet render(api)}
              <FormatInputs
                format={inputFormat}
                onFormatChange={(next) => (inputFormat = next)}
                color={api().value}
                onCommit={(next) => commitField(api(), next)}
                {disabled}
                {readOnly}
                container={container ?? undefined}
              />
            {/snippet}
          </ArkColorPicker.Context>
        {/if}

        {#if swatches && swatches.length > 0}
          <ArkColorPicker.SwatchGroup class="color-picker__swatches">
            {#each swatches as swatch (swatch)}
              <ArkColorPicker.SwatchTrigger value={swatch} class="color-picker__swatch-trigger">
                <ArkColorPicker.Swatch value={swatch} class="color-picker__swatch" />
              </ArkColorPicker.SwatchTrigger>
            {/each}
          </ArkColorPicker.SwatchGroup>
        {/if}
      </ArkColorPicker.Content>
    </ArkColorPicker.Positioner>
  </Portal>

  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <!-- The input is the form value and carries no visible label of its own, so
       without a name it is announced as an unlabelled textbox. -->
  <ArkColorPicker.HiddenInput aria-label={label ?? "Color"} />
  <!--
    Ark's hidden input carries the machine's own notation, which is the
    submitted value for the three formats the machine can hold. Hex and OKLCH it
    cannot, so for those the name is withheld from the machine (see `name` on
    the root) and given to an input that writes what this component says it
    emits. Ark's input stays either way: the machine finds it by id to track
    form resets.
  -->
  {#if !emitsMachineFormat && name}
    <ArkColorPicker.Context>
      {#snippet render(api)}
        <input type="hidden" {name} value={toEmitted(api().value)} />
      {/snippet}
    </ArkColorPicker.Context>
  {/if}
</ArkColorPicker.Root>
