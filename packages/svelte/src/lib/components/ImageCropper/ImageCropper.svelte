<script lang="ts">
  import { untrack } from "svelte";
  import { ImageCropper as ArkImageCropper } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { imageCropperStyles } from "@ui-organized/core";
  import { createZoomRounder, trackImageCropperFit } from "@ui-organized/core/image-cropper";
  import type { ImageCropperProps } from "./ImageCropper.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/ImageCropper/ImageCropper.css";
  import { keptValue } from "../../internal/kept.svelte.js";
  import ImageCropperAreaReporter from "./ImageCropperAreaReporter.svelte";

  /** Every corner and edge, in the order zag names them. */
  const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

  let {
    src,
    alt = "",
    label,
    helperText,
    initialCrop,
    aspectRatio,
    cropShape = "rectangle",
    onCropChange,
    onAreaChange,
    zoom = $bindable(),
    defaultZoom,
    onZoomChange,
    minZoom,
    maxZoom,
    showGrid = true,
    fixedCropArea,
    size = "md",
    class: className,
  }: ImageCropperProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => zoom, (next) => (zoom = next));

  // Every change goes through it, reported or not, so it knows the last zoom.
  const roundZoomChange = createZoomRounder(untrack(() => zoom ?? defaultZoom ?? 1));
  // The zoom last reported, so the zoom handed back is told apart from one the
  // page chose (see ImageCropperAreaReporter.svelte).
  const echo: { current: number | undefined } = { current: undefined };
  // The machine's crop changes, for the area's tracker (core's `cropMoved`).
  const cropMoved = { current: () => {} };

  // The viewport takes the picture's shape, written as the picture loads and
  // before zag measures it (see core's trackImageCropperFit). Effects run
  // before the browser's next task, so this is listening before any load; again
  // for each picture, whose root is a new element.
  let root = $state<HTMLElement | null>(null);
  $effect(() => {
    if (root) return trackImageCropperFit(root);
  });
</script>

<!--
  A new picture gets a new machine (core's imageCropper.ts says why). It starts
  at the kept zoom, which is where the last one ended once the zoom has changed.
-->
{#key src}
  <ArkImageCropper.Root
    bind:ref={root}
    class={clsx(imageCropperStyles({ size, cropShape }), className)}
    {initialCrop}
    {aspectRatio}
    {cropShape}
    onCropChange={(details) => {
      cropMoved.current();
      onCropChange?.(details.crop);
    }}
    zoom={kept.current}
    {defaultZoom}
    onZoomChange={(details) => {
      const next = roundZoomChange(details.zoom);
      if (next === undefined) return;
      // Only a zoom the page has not got yet can come back as an echo.
      if (next !== kept.current) echo.current = next;
      kept.current = next;
      onZoomChange?.(next);
    }}
    {minZoom}
    {maxZoom}
    {fixedCropArea}
  >
    {#if label}<span class="field__label">{label}</span>{/if}

    <ArkImageCropper.Viewport class="image-cropper__viewport">
      <ArkImageCropper.Image {src} {alt} class="image-cropper__image" />
      <ArkImageCropper.Selection class="image-cropper__selection">
        {#if showGrid}
          <ArkImageCropper.Grid axis="horizontal" class="image-cropper__grid" />
          <ArkImageCropper.Grid axis="vertical" class="image-cropper__grid" />
        {/if}
        <!--
          Handles are rendered even when `fixedCropArea` is set — zag disables them
          rather than removing them, so the box keeps its shape.
        -->
        {#each HANDLES as position (position)}
          <ArkImageCropper.Handle
            {position}
            class={`image-cropper__handle image-cropper__handle--${position}`}
          />
        {/each}
      </ArkImageCropper.Selection>
    </ArkImageCropper.Viewport>

    {#if helperText}<span class="field__description">{helperText}</span>{/if}
    <ImageCropperAreaReporter
      root={() => root}
      zoom={() => kept.current}
      {echo}
      {cropMoved}
      {onAreaChange}
    />
  </ArkImageCropper.Root>
{/key}
