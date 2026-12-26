<script lang="ts">
  import { SignaturePad as ArkSignaturePad, useSignaturePadContext } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { OMIT_ARIA, signaturePadStyles } from "@ui-organized/core";
  import Button from "../Button/Button.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import type { SignaturePadProps } from "./SignaturePad.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/SignaturePad/SignaturePad.css";
  import { glyph } from "../../icons/glyph.js";
  import { keptValue } from "../../internal/kept.svelte.js";
  import MachineReset from "../../internal/MachineReset.svelte";
  import { reportableInput } from "../../internal/reportableInput.js";

  const hiddenInput = reportableInput("signature-pad", '[data-part="control"]');

  const DEFAULT_STROKE_WIDTH = 2;

  let {
    label,
    helperText,
    error,
    paths = $bindable(),
    defaultPaths,
    onDraw,
    onDrawEnd,
    strokeWidth = DEFAULT_STROKE_WIDTH,
    showGuide = true,
    showClear = true,
    clearLabel = "Clear",
    size = "md",
    variant,
    required,
    disabled,
    readOnly,
    name,
    class: className,
  }: SignaturePadProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => paths, (next) => (paths = next));

  let resetRoot = $state<HTMLElement | null>(null);

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
</script>

<ArkSignaturePad.Root
  bind:ref={resetRoot}
  class={clsx(signaturePadStyles({ size, variant }), className)}
  paths={kept.current}
  {defaultPaths}
  onDraw={(details) => {
    kept.current = details.paths;
    onDraw?.(details.paths);
  }}
  onDrawEnd={onDrawEnd && ((details) => onDrawEnd(details.paths, details.getDataUrl))}
  drawing={{ size: strokeWidth }}
  {required}
  {disabled}
  {readOnly}
  {name}
>
  {#if label}
    <ArkSignaturePad.Label class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </ArkSignaturePad.Label>
  {/if}

  <ArkSignaturePad.Control class="signature-pad__control">
    <!--
      Ark's `Segment` renders the whole signature: it maps the machine's `paths`
      itself and appends the in-progress `currentPath`. So it is rendered ONCE.

      It used to be mapped over `api().paths`, which produced one `<svg>` per
      stroke, each drawing every stroke — N copies stacked exactly on top of one
      another — and the `path` prop Ark does not read was spread onto the `<svg>`
      as a stray attribute. It looked right, because the topmost copy is the
      correct one.
    -->
    <ArkSignaturePad.Segment class="signature-pad__segment" />
    {#if showGuide}<ArkSignaturePad.Guide class="signature-pad__guide" />{/if}
  </ArkSignaturePad.Control>

  <!--
    The clear control *is* the library Button, projected through Ark's asChild so
    it inherits every interactive token instead of restating them.
  -->
  {#if showClear}
    <!--
      Named by its label. zag's "clear signature" replaced it, which failed WCAG
      2.5.3 (label in name) once `clearLabel` was anything but "Clear". An empty
      label leaves the icon alone, and zag's name with it.
    -->
    <ArkSignaturePad.ClearTrigger aria-label={clearLabel ? OMIT_ARIA : undefined}>
      {#snippet asChild(props)}
        <Button
          intent="ghost"
          {size}
          type="button"
          icon={glyph("refresh")}
          {...props()}
        >
          {clearLabel}
        </Button>
      {/snippet}
    </ArkSignaturePad.ClearTrigger>
  {/if}

  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <!--
    The hidden input requires an explicit value, and the machine offers two
    forms: the stroke paths, and a rasterised data URL from `getDataUrl` — which
    is async and so cannot feed a render-time prop. The paths are submitted
    instead: they are lossless, resolution independent, and deterministic. Reach
    for the PNG via `onDrawEnd`, whose details carry `getDataUrl`, when a raster
    is what the server wants.
  -->
  <ArkSignaturePad.Context>
    {#snippet render(api)}
      <!--
        Ark makes it read-only, which takes it out of validation, so `required`
        never blocked an empty pad; and `hidden`, which would block it with no
        message. Visually hidden and writable instead, with focus moving on to
        the pad.
      -->
      <ArkSignaturePad.HiddenInput
        {...hiddenInput}
        value={api().paths.join(" ")}
        readonly={false}
      />
    {/snippet}
  </ArkSignaturePad.Context>
  <!-- A form reset clears the drawing. -->
  <MachineReset
    context={useSignaturePadContext}
    root={() => resetRoot}
    onReset={(api) => {
      if (!api.empty) api.clear();
    }}
  />
</ArkSignaturePad.Root>
