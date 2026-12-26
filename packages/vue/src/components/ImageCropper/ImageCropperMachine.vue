<script setup lang="ts">
/**
 * One picture's machine and the root it renders. Internal: ImageCropper.vue
 * renders it keyed on `src`, so a new picture gets a new machine (core's
 * imageCropper.ts says why), and passes the parts in through the slot.
 *
 * Built with `useImageCropper` and `RootProvider` rather than
 * `ImageCropper.Root`, which drops its props in Ark Vue (see ImageCropper.vue).
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  ImageCropper as ArkImageCropper,
  useImageCropper,
  type UseImageCropperProps,
} from "@ark-ui/vue";
import { trackImageCropperFit } from "@ui-organized/core/image-cropper";

const props = defineProps<{
  /** The machine's props, as ImageCropper.vue builds them. */
  options: UseImageCropperProps;
  /** The zoom the machine starts at. Read once, as the machine reads it. */
  startZoom?: number;
  rootClass?: string;
}>();

const startZoom = props.startZoom;
const cropper = useImageCropper(
  computed(() =>
    startZoom === undefined ? props.options : { ...props.options, defaultZoom: startZoom },
  ),
);

// The viewport takes the picture's shape, written as the picture loads and
// before zag measures it (see core's trackImageCropperFit). Ark exposes the
// rendered element as `$el`.
const root = ref<{ $el?: unknown } | null>(null);
let stopFitting: (() => void) | undefined;
onMounted(() => {
  const el = root.value?.$el;
  if (el instanceof HTMLElement) stopFitting = trackImageCropperFit(el);
});
onBeforeUnmount(() => stopFitting?.());
</script>

<template>
  <ArkImageCropper.RootProvider ref="root" :value="cropper" :class="rootClass">
    <slot />
  </ArkImageCropper.RootProvider>
</template>
