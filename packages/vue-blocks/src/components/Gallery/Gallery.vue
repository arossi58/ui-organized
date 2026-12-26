<!--
  A grid of images, a masonry of them at their own heights, or a carousel,
  under a heading, each with its caption. Slot: `actions`.

  The images are a list, so a screen reader hears how many there are, and
  each with a caption is a figure. With `lightbox`, each is a button that
  opens a dialog holding every image in a carousel, at the one pressed. The
  dialog is only rendered while open, and closing it puts focus on the button
  of the image it closed on. React's Gallery renders the same markup.
-->
<script setup lang="ts">
import { computed, h, onBeforeUnmount, ref, useAttrs, useId } from "vue";
import { Carousel, Dialog, DialogContent } from "@ui-organized/vue";
import {
  blockGalleryListStyles,
  blockGalleryStyles,
  galleryImageKey,
  galleryKeyIndex,
  returnGalleryFocus,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { keyedParts } from "../../internal/keyed.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import GalleryFigure from "./GalleryFigure.vue";
import type { GalleryProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions"]);
const props = withDefaults(defineProps<GalleryProps>(), {
  headingLevel: 2,
  variant: "grid",
  columns: 3,
  aspectRatio: "landscape",
  align: "center",
  lightbox: false,
  lightboxLabel: "Image viewer",
  label: "Gallery",
  as: "section",
});
const slots = defineSlots<{ actions?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

// The carousel's page, held here so the lightbox can leave it on the image
// it closed on, and so only that slide's button is in the tab order.
const page = ref(0);
// The lightbox: whether it is open, the image it shows, the button that
// opened it, and what had focus then (the button, or in Safari, which never
// focuses a clicked button, whatever had it before).
const open = ref(false);
const index = ref(0);
let opener = 0;
let focused: Element | null = null;
const buttons: (HTMLButtonElement | null)[] = [];
let cancelFocus: (() => void) | undefined;
onBeforeUnmount(() => cancelFocus?.());

const count = computed(() => props.images.length);
const current = computed(() => Math.min(index.value, count.value - 1));
const showing = computed(() => props.lightbox && open.value && count.value > 0);

function openAt(at: number, button: HTMLButtonElement) {
  cancelFocus?.();
  opener = at;
  focused = button.ownerDocument.activeElement;
  index.value = at;
  open.value = true;
}

function close() {
  open.value = false;
  if (props.variant === "carousel") page.value = current.value;
  const target = buttons[current.value];
  if (target) cancelFocus = returnGalleryFocus(target, [buttons[opener], focused]);
}

// The arrows move from anywhere in the dialog. A key the carousel's own
// parts have already handled (its dots, or its track once focused) is
// marked handled, and left alone here.
function onViewerKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  const dir = getComputedStyle(event.currentTarget as Element).direction === "rtl" ? "rtl" : "ltr";
  const next = galleryKeyIndex(event, current.value, count.value, dir);
  if (next == null) return;
  event.preventDefault();
  index.value = next;
}

const setButton = (at: number) => (button: HTMLButtonElement | null) => {
  buttons[at] = button;
};

// A carousel takes each slide's content as a component, kept by the image's
// key, so equal images in new objects redraw a slide and never remount it. A
// slide out of view is hidden from screen readers, so its button leaves the
// tab order too.
const figures = keyedParts(() => props.images, galleryImageKey, {
  slide: (image, at) =>
    h(GalleryFigure, {
      image,
      lightbox: props.lightbox,
      hidden: at !== page.value,
      buttonRef: setButton(at),
      onOpen: (button: HTMLButtonElement) => openAt(at, button),
    }),
  view: (image) =>
    h("figure", { class: "block-gallery__view" }, [
      h("img", {
        class: "block-gallery__view-image",
        src: image.src,
        alt: image.alt,
        width: image.width,
        height: image.height,
        loading: "lazy",
        decoding: "async",
      }),
      image.caption != null
        ? h(
            "figcaption",
            { class: "block-gallery__view-caption text-default-body-medium" },
            image.caption,
          )
        : null,
    ]),
});
const slides = computed(() =>
  figures.value.map(({ item, parts }) => ({ id: galleryImageKey(item), content: parts.slide })),
);
const views = computed(() =>
  figures.value.map(({ item, parts }) => ({ id: galleryImageKey(item), content: parts.view })),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockGalleryStyles({
      variant: props.variant,
      align: props.align,
      aspectRatio: props.aspectRatio,
    }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-gallery__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <Carousel
        v-if="variant === 'carousel'"
        class="block-gallery__carousel"
        :label="label"
        :page="page"
        :slides="slides"
        @page-change="(next: number) => (page = next)"
      />
      <ul v-else :class="blockGalleryListStyles({ variant, columns })">
        <li v-for="(image, at) in images" :key="galleryImageKey(image)" class="block-gallery__item">
          <GalleryFigure
            :image="image"
            :lightbox="lightbox"
            :button-ref="setButton(at)"
            @open="(button: HTMLButtonElement) => openAt(at, button)"
          />
        </li>
      </ul>
    </div>
    <Dialog v-if="showing" open @open-change="(next: boolean) => !next && close()">
      <DialogContent
        size="lg"
        class="block-gallery__lightbox"
        :aria-label="lightboxLabel"
        @keydown="onViewerKeyDown"
      >
        <Carousel
          class="block-gallery__viewer"
          :page="current"
          :slides="views"
          @page-change="(next: number) => (index = next)"
        />
      </DialogContent>
    </Dialog>
  </Section>
</template>
