<script setup lang="ts">
/**
 * One picture's machine and the root it renders. Internal: ImageCropper.vue
 * renders it keyed on `src`, so a new picture gets a new machine (core's
 * imageCropper.ts says why), and passes the parts in through the slot.
 *
 * Built with `useImageCropper` and `RootProvider` rather than
 * `ImageCropper.Root`, which drops its props in Ark Vue (see ImageCropper.vue).
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  ImageCropper as ArkImageCropper,
  useImageCropper,
  type ImageCropperCropChangeDetails,
  type UseImageCropperProps,
} from "@ark-ui/vue";
import {
  readImageCropperArea,
  roundZoom,
  trackImageCropperArea,
  trackImageCropperFit,
  type ImageCropperAreaTracker,
} from "@ui-organized/core/image-cropper";
import type { GetCroppedImage, ImageCropperArea } from "./ImageCropper.types.js";

const props = defineProps<{
  /** The machine's props, as ImageCropper.vue builds them. */
  options: UseImageCropperProps;
  /** The zoom the machine starts at. Read once, as the machine reads it. */
  startZoom?: number;
  rootClass?: string;
  /** The zoom last reported to the page, which a controlled `zoom` hands back unchanged. */
  echo?: { current: number | undefined };
}>();
const emit = defineEmits<{
  /** The area, when core's `trackImageCropperArea` reports it (#311). */
  area: [area: ImageCropperArea, getCroppedImage: GetCroppedImage];
}>();

const startZoom = props.startZoom;
let tracker: ImageCropperAreaTracker | undefined;
const cropper = useImageCropper(
  computed(() => {
    const options =
      startZoom === undefined ? props.options : { ...props.options, defaultZoom: startZoom };
    return {
      ...options,
      // Passed on to the area's tracker too (core's `cropMoved`).
      onCropChange(details: ImageCropperCropChangeDetails) {
        tracker?.cropMoved();
        options.onCropChange?.(details);
      },
    };
  }),
);

// The viewport takes the picture's shape, written as the picture loads and
// before zag measures it (see core's trackImageCropperFit). Ark exposes the
// rendered element as `$el`.
const root = ref<{ $el?: unknown } | null>(null);
let stopFitting: (() => void) | undefined;
// And the area, reported by core's rules. The machine's state is current as
// soon as it is set, so the default wait, a new task, is enough.
onMounted(() => {
  const el = root.value?.$el;
  if (!(el instanceof HTMLElement)) return;
  stopFitting = trackImageCropperFit(el);
  const getCroppedImage: GetCroppedImage = (options) => cropper.value.getCroppedImage(options);
  tracker = trackImageCropperArea(el, {
    read: () => readImageCropperArea(cropper.value),
    report: (area) => emit("area", area, getCroppedImage),
  });
});
onBeforeUnmount(() => {
  stopFitting?.();
  tracker?.stop();
});

// A zoom the page set. Not one it only handed back: that zoom was the
// machine's own, already reported with whatever moved it.
watch(
  () => props.options.zoom,
  (zoom) => {
    if (zoom === undefined) return;
    if (props.echo && roundZoom(zoom) === props.echo.current) {
      props.echo.current = undefined;
      return;
    }
    tracker?.changed();
  },
);
</script>

<template>
  <ArkImageCropper.RootProvider ref="root" :value="cropper" :class="rootClass">
    <slot />
  </ArkImageCropper.RootProvider>
</template>
