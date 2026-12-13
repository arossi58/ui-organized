<!--
  One of a Gallery's images, as a figure with its caption. With a lightbox the
  picture is a button that opens it; the caption stays outside the button, so
  it isn't part of the button's name.

  The picture is lazy, so a long gallery loads as it is scrolled to; its
  `width` and `height` hold its space until then.
-->
<script setup lang="ts">
import type { GalleryImage } from "../../types.js";

defineProps<{
  image: GalleryImage;
  lightbox: boolean;
  /** Out of the tab order: a carousel's slide that is out of view. */
  hidden?: boolean;
  /** Given the button, and `null` once it is gone. */
  buttonRef?: (button: HTMLButtonElement | null) => void;
}>();
const emit = defineEmits<{ open: [button: HTMLButtonElement] }>();
</script>

<template>
  <figure class="block-gallery__figure">
    <button
      v-if="lightbox"
      :ref="(el) => buttonRef?.(el as HTMLButtonElement | null)"
      type="button"
      class="block-gallery__open"
      aria-haspopup="dialog"
      :tabindex="hidden ? -1 : undefined"
      @click="emit('open', $event.currentTarget as HTMLButtonElement)"
    >
      <img
        class="block-gallery__image"
        :src="image.src"
        :alt="image.alt"
        :width="image.width"
        :height="image.height"
        loading="lazy"
        decoding="async"
      />
    </button>
    <img
      v-else
      class="block-gallery__image"
      :src="image.src"
      :alt="image.alt"
      :width="image.width"
      :height="image.height"
      loading="lazy"
      decoding="async"
    />
    <figcaption v-if="image.caption != null" class="block-gallery__caption text-default-body-small">
      {{ image.caption }}
    </figcaption>
  </figure>
</template>
