<!--
  One quote, as a figure: what was said, then who said it. Slot: `logo`, the
  company's mark above the quote, which Testimonials fills from its
  `#item-logo` for the items that have one.
-->
<script setup lang="ts">
import { computed } from "vue";
import { AvatarLabel, Icon, internalGlyph as glyph } from "@ui-organized/vue";
import { cx, testimonialRating, testimonialStars } from "@ui-organized/blocks-core";
import type { TestimonialItem } from "../../types.js";

const props = defineProps<{
  item: TestimonialItem;
  featured?: boolean;
  ratingMax: number;
  ratingLabel: (rating: number, max: number) => string;
}>();
const slots = defineSlots<{ logo?: () => unknown }>();

const stars = computed(() =>
  props.item.rating != null ? testimonialStars(props.item.rating, props.ratingMax) : [],
);
const ratingText = computed(() =>
  props.item.rating != null
    ? props.ratingLabel(testimonialRating(props.item.rating, props.ratingMax), props.ratingMax)
    : "",
);
</script>

<template>
  <figure :class="cx('block-testimonial', featured && 'block-testimonial--featured')">
    <div v-if="slots.logo" class="block-testimonial__logo"><slot name="logo" /></div>
    <div v-if="item.rating != null" class="block-testimonial__rating">
      <span class="block-testimonial__stars" aria-hidden="true"
        ><span
          v-for="(filled, index) in stars"
          :key="index"
          :class="cx('block-testimonial__star', filled && 'block-testimonial__star--filled')"
          ><Icon :name="glyph('star')" :size="featured ? 24 : 20" /></span
      ></span>
      <span class="block-testimonial__sr">{{ ratingText }}</span>
    </div>
    <blockquote
      :class="
        cx(
          'block-testimonial__quote',
          featured ? 'text-default-heading-medium' : 'text-default-body-large',
        )
      "
    >
      <p>{{ item.quote }}</p>
    </blockquote>
    <figcaption class="block-testimonial__author">
      <AvatarLabel
        :name="item.author.name"
        :description="item.author.description"
        :src="item.author.avatar"
        :size="featured ? 'lg' : 'md'"
      />
    </figcaption>
  </figure>
</template>
