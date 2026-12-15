<!--
  A rating, as ProductCard and ProductHeader draw it: RatingGroup's stars, to
  the nearest half, and the count. Both are a picture (`aria-hidden`, and the
  stars `inert`, since a read-only RatingGroup still takes focus); the words
  beside them say each once. An empty label draws no span.

  With an `href` (or a `to` and the block's `linkAs`) the rating is the block's
  link. React's blocks share the same piece (internal/product.tsx,
  `ProductRating`).
-->
<script setup lang="ts">
import { computed, h, type FunctionalComponent } from "vue";
import { RatingGroup } from "@ui-organized/vue";
import {
  PRODUCT_LABELS,
  blockProductRatingStyles,
  productRatingLabel,
  productRatingMax,
  productRatingStars,
  productReviewsLabel,
  type BlockProductRatingData,
} from "@ui-organized/blocks-core";
import BlockLink from "./BlockLink.vue";
import type { BlockLinkAs } from "../types.js";

const props = withDefaults(
  defineProps<{
    rating: BlockProductRatingData;
    /** The size of its count: a card's (`sm`) or a product page's (`md`). */
    size: "sm" | "md";
    /** The rating in words. `{value}` is the rating and `{max}` its scale. */
    ratingLabel?: string;
    /** The count in words. `{count}` is the number. */
    reviewsLabel?: string;
    /** Where the rating leads, such as the reviews. With it, the rating is a link. */
    href?: string;
    /** Where the block's `linkAs` takes the rating. */
    to?: string | object;
    linkAs?: BlockLinkAs;
  }>(),
  { ratingLabel: PRODUCT_LABELS.rating, reviewsLabel: PRODUCT_LABELS.reviews },
);

const linked = computed(
  () => props.href != null || (props.linkAs != null && props.to !== undefined),
);

/** The stars and the count, with each one's words: inside the link, or the plain root. */
const Content: FunctionalComponent = () => {
  const { rating } = props;
  const words = productRatingLabel(props.ratingLabel, rating);
  const reviews = rating.count != null ? productReviewsLabel(props.reviewsLabel, rating.count) : "";
  return [
    h(
      "span",
      { class: "block-product__stars", "aria-hidden": "true", inert: "" },
      h(RatingGroup, {
        readOnly: true,
        allowHalf: true,
        count: productRatingMax(rating),
        modelValue: productRatingStars(rating),
        size: "sm",
      }),
    ),
    words !== "" ? h("span", { class: "block-product__sr" }, words) : null,
    rating.count != null
      ? h("span", { class: "block-product__reviews", "aria-hidden": "true" }, String(rating.count))
      : null,
    reviews !== "" ? h("span", { class: "block-product__sr" }, reviews) : null,
  ];
};
</script>

<template>
  <BlockLink
    v-if="linked"
    :class="blockProductRatingStyles({ size })"
    :link="{ label: '', href, to }"
    :link-as="linkAs"
    ><Content
  /></BlockLink>
  <div v-else :class="blockProductRatingStyles({ size })"><Content /></div>
</template>
