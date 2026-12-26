<script setup lang="ts">
import { computed, useAttrs } from "vue";
import {
  ImageCropper as ArkImageCropper,
  type ImageCropperCropChangeDetails,
  type ImageCropperZoomChangeDetails,
} from "@ark-ui/vue";
import { clsx } from "clsx";
import { imageCropperStyles } from "@ui-organized/core";
import { createZoomRounder, roundZoom } from "@ui-organized/core/image-cropper";
import { definedOnly } from "../../props.js";
import type {
  GetCroppedImage,
  ImageCropperArea,
  ImageCropperProps,
} from "./ImageCropper.types.js";
import ImageCropperMachine from "./ImageCropperMachine.vue";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
import "@ui-organized/core/components/ImageCropper/ImageCropper.css";

/** Every corner and edge, in the order zag names them. */
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

defineOptions({ inheritAttrs: false });
// `showGrid` defaults to *true* and `fixedCropArea` is forwarded to the machine,
// so both have to say so here: Vue casts an absent Boolean prop to `false`, and
// neither default survives that on its own. See ../../props.ts.
const props = withDefaults(defineProps<ImageCropperProps>(), {
  alt: "",
  cropShape: "rectangle",
  showGrid: true,
  size: "md",
  fixedCropArea: undefined,
});
const emit = defineEmits<{
  cropChange: [crop: { x: number; y: number; width: number; height: number }];
  /**
   * The part of the picture the crop box holds, in the picture's own pixels,
   * and `getCroppedImage` to draw it. Emitted once the picture has loaded and
   * the box is laid out on it (again for a new `src`), then at the end of each
   * change: when a drag, resize, pan or pinch ends, after each key press that
   * moves, resizes, zooms or pans, once the wheel rests after zooming, and
   * after a new `zoom` from the page. Only when the area changed; `cropChange`
   * is the one that follows a drag as it moves.
   */
  areaChange: [area: ImageCropperArea, getCroppedImage: GetCroppedImage];
  "update:zoom": [zoom: number];
  zoomChange: [zoom: number];
}>();

const attrs = useAttrs();

// Every change goes through it, reported or not, so it knows the last zoom.
const roundZoomChange = createZoomRounder(props.zoom ?? props.defaultZoom ?? 1);
// Where the zoom is, so the next picture's machine starts there. Not reactive:
// it is read when a new machine renders, and a change re-renders nothing.
const zoomNow = { current: props.zoom ?? props.defaultZoom ?? 1 };
// The zoom last reported, so a controlled `zoom` handed back is told apart from
// one the page chose (see ImageCropperMachine.vue).
const echo: { current: number | undefined } = { current: undefined };

const rootClass = computed(() =>
  clsx(
    imageCropperStyles({ size: props.size, cropShape: props.cropShape }),
    attrs.class as string,
  ),
);

/**
 * The machine is built with `useImageCropper` and handed to `RootProvider`
 * (in ImageCropperMachine.vue), rather than letting `ImageCropper.Root` build it.
 *
 * Ark Vue 5.39's `image-cropper-root` calls `useImageCropper({}, emit)` — an
 * empty object where its own props should go — so every prop it declares
 * (`cropShape`, `aspectRatio`, `fixedCropArea`, the zoom bounds) is accepted,
 * removed from `$attrs` because it is declared, and then dropped. Nothing warns.
 * The symptom is a circular crop that renders `data-shape="rectangle"` and a
 * `fixedCropArea` that stays draggable — a wrapper bug, not a machine one: Ark
 * React and Ark Svelte both forward their props, and the parity gate reddens on
 * `data-shape` and `data-disabled` when this is removed.
 *
 * `RootProvider` renders exactly what `Root` does — the same `getRootProps()` on
 * the same `ark.div` — so this costs no DOM difference. Delete it, and go back
 * to `ImageCropper.Root`, once the wrapper is fixed upstream.
 */
const machineProps = computed(() => ({
  ...definedOnly({
    initialCrop: props.initialCrop,
    aspectRatio: props.aspectRatio,
    cropShape: props.cropShape,
    zoom: props.zoom,
    defaultZoom: props.defaultZoom,
    minZoom: props.minZoom,
    maxZoom: props.maxZoom,
    fixedCropArea: props.fixedCropArea,
  }),
  onCropChange(details: ImageCropperCropChangeDetails) {
    emit("cropChange", details.crop);
  },
  onZoomChange(details: ImageCropperZoomChangeDetails) {
    zoomNow.current = roundZoom(details.zoom);
    const zoom = roundZoomChange(details.zoom);
    if (zoom === undefined) return;
    // Only a zoom the page has not got yet can come back as an echo: the
    // machine also reports a zoom the page set, once it has followed it.
    if (zoom !== props.zoom) echo.current = zoom;
    emit("update:zoom", zoom);
    emit("zoomChange", zoom);
  },
}));
</script>

<template>
  <!-- A new picture gets a new machine (core's imageCropper.ts says why). -->
  <ImageCropperMachine
    :key="src"
    :options="machineProps"
    :start-zoom="zoomNow.current"
    :root-class="rootClass"
    :echo="echo"
    @area="(area, getCroppedImage) => emit('areaChange', area, getCroppedImage)"
  >
    <span v-if="label" class="field__label">{{ label }}</span>

    <ArkImageCropper.Viewport class="image-cropper__viewport">
      <ArkImageCropper.Image :src="src" :alt="alt" class="image-cropper__image" />
      <ArkImageCropper.Selection class="image-cropper__selection">
        <template v-if="showGrid">
          <ArkImageCropper.Grid axis="horizontal" class="image-cropper__grid" />
          <ArkImageCropper.Grid axis="vertical" class="image-cropper__grid" />
        </template>
        <!--
          Handles are rendered even when `fixedCropArea` is set — zag disables
          them rather than removing them, so the box keeps its shape.
        -->
        <ArkImageCropper.Handle
          v-for="position in HANDLES"
          :key="position"
          :position="position"
          :class="`image-cropper__handle image-cropper__handle--${position}`"
        />
      </ArkImageCropper.Selection>
    </ArkImageCropper.Viewport>

    <span v-if="helperText" class="field__description">{{ helperText }}</span>
  </ImageCropperMachine>
</template>
