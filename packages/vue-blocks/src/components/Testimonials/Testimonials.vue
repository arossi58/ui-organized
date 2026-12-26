<!--
  A heading over what customers say: each quote with who said it, and their
  rating if there is one. Slots: `actions`, `footer`, and `item-logo`, scoped
  with `{ item, index }`, for each item that has a `logo`.

  Each quote is a figure, its words a blockquote and its author the caption,
  so a screen reader hears who said what. A rating's stars are decoration; the
  rating is also written out. A marquee pauses from its button or while
  hovered, and for readers who prefer less motion, does not move at all.
  React's Testimonials renders the same markup.
-->
<script setup lang="ts">
import { computed, h, useAttrs, useId, type VNode } from "vue";
import { Card, Carousel, Marquee } from "@ui-organized/vue";
import {
  blockGridStyles,
  blockTestimonialsStyles,
  cx,
  testimonialsColumns,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { keyedParts } from "../../internal/keyed.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import TestimonialQuote from "./TestimonialQuote.vue";
import type { TestimonialItem, TestimonialsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<TestimonialsProps>(), {
  headingLevel: 2,
  variant: "grid",
  align: "center",
  perSlide: 1,
  ratingMax: 5,
  ratingLabel: (rating: number, max: number) => `Rated ${rating} out of ${max}`,
  label: "Testimonials",
  speed: 30,
  pauseLabel: "Pause testimonials",
  playLabel: "Play testimonials",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    footer?: () => unknown;
    "item-logo"?: (scope: { item: TestimonialItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "footer", "item-logo"]);
const attrs = useAttrs();
const titleId = useId();

const key = (item: TestimonialItem) => item.id ?? item.author.name;
/** Whether an item's mark is drawn: it has a `logo`, and the block an `#item-logo`. */
const hasLogo = (item: TestimonialItem) => item.logo != null && !!slots["item-logo"];

const host = computed(() =>
  hostAttrs(
    attrs,
    blockTestimonialsStyles({ variant: props.variant, align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    blockGridStyles({
      columns: props.columns ?? testimonialsColumns(props.items.length),
      gap: "md",
    }),
    "block-testimonials__list",
  ),
);

// A carousel's slides and a marquee's items take their content as components,
// so the quotes there are drawn in render functions; the grid and featured
// variants draw the same parts in the template.
function quote(item: TestimonialItem, index: number, featured: boolean): VNode {
  return h(
    TestimonialQuote,
    {
      key: key(item),
      item,
      featured,
      ratingMax: props.ratingMax,
      ratingLabel: props.ratingLabel,
    },
    hasLogo(item) ? { logo: () => slots["item-logo"]!({ item, index }) } : {},
  );
}
function card(item: TestimonialItem, index: number): VNode {
  return h(
    Card,
    { key: key(item), padding: "none", class: "block-testimonials__card" },
    { default: () => quote(item, index, false) },
  );
}

// Each slide and each marquee item is kept by its key, so equal items in new
// objects redraw it and never remount it.
const slideGroups = computed(() => {
  const out: { start: number; items: TestimonialItem[] }[] = [];
  for (let start = 0; start < props.items.length; start += props.perSlide) {
    out.push({ start, items: props.items.slice(start, start + props.perSlide) });
  }
  return out;
});
const slideKey = (group: { items: TestimonialItem[] }) => group.items.map(key).join("|");
const slideParts = keyedParts(() => slideGroups.value, slideKey, {
  content: ({ start, items }) =>
    h(
      "div",
      {
        class: cx("block-testimonials__slide", `block-testimonials__slide--${props.perSlide}`),
      },
      items.map((item, i) =>
        props.perSlide === 1 ? quote(item, start + i, true) : card(item, start + i),
      ),
    ),
});
const slides = computed(() =>
  slideParts.value.map(({ item, parts }) => ({ id: slideKey(item), content: parts.content })),
);

// The cards sit space-06 apart, as a slide's do. The pause button is the
// Marquee's own, named for what it holds.
const marqueeParts = keyedParts(() => props.items, key, { content: card });
const marqueeItems = computed(() =>
  marqueeParts.value.map(({ item, parts }) => ({ id: key(item), content: parts.content })),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-testimonials__layout">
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
        class="block-testimonials__carousel"
        :label="label"
        :slides="slides"
        spacing="var(--spacing-space-06)"
      />
      <Marquee
        v-else-if="variant === 'marquee'"
        class="block-testimonials__marquee"
        :items="marqueeItems"
        :speed="speed"
        spacing="var(--spacing-space-06)"
        pause-on-interaction
        :pause-label="pauseLabel"
        :play-label="playLabel"
      />
      <div v-else-if="variant === 'featured'" class="block-testimonials__featured">
        <TestimonialQuote
          v-for="(item, index) in items"
          :key="key(item)"
          :item="item"
          featured
          :rating-max="ratingMax"
          :rating-label="ratingLabel"
        >
          <template v-if="hasLogo(item)" #logo
            ><slot name="item-logo" :item="item" :index="index"
          /></template>
        </TestimonialQuote>
      </div>
      <ul v-else :class="listClass">
        <li v-for="(item, index) in items" :key="key(item)" class="block-testimonials__item">
          <Card padding="none" class="block-testimonials__card">
            <TestimonialQuote :item="item" :rating-max="ratingMax" :rating-label="ratingLabel">
              <template v-if="hasLogo(item)" #logo
                ><slot name="item-logo" :item="item" :index="index"
              /></template>
            </TestimonialQuote>
          </Card>
        </li>
      </ul>
      <div v-if="slots.footer" class="block-testimonials__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
