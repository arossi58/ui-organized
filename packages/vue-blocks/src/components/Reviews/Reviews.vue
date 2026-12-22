<!--
  What customers scored something, and what they said: a summary (the
  average, its stars and how the scores are spread) and the reviews. Slots:
  `actions`, `action`, `footer` and `no-reviews`.

  The reviews are a list of articles, each with its author, its rating in
  stars and in words, its date as a `<time>`, and its title as a heading one
  level below the section's. Each distribution row is a meter named for its
  score. The block does no fetching, sorting or averaging: the numbers come
  in as they are shown. React's Reviews renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { AvatarLabel, Meter, Tag } from "@ui-organized/vue";
import {
  blockReviewsStyles,
  formatReviewAverage,
  reviewDistribution,
  reviewDistributionLabel,
  reviewKey,
  reviewRatingLabel,
  reviewStars,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import ReviewRating from "./ReviewRating.vue";
import type { ReviewsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ReviewsProps>(), {
  headingLevel: 2,
  layout: "stacked",
  max: 5,
  ratingLabel: "{rating} out of {max} stars",
  distributionLabel: "{stars}-star",
  align: "center",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    action?: () => unknown;
    footer?: () => unknown;
    "no-reviews"?: () => unknown;
  }>
>();
useBlockSlots(["actions", "action", "footer", "no-reviews"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const reviewLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);
const average = computed(() => (props.summary ? formatReviewAverage(props.summary.average) : ""));
const rows = computed(() =>
  props.summary?.distribution != null
    ? reviewDistribution(props.summary, props.max).map((row) => ({
        ...row,
        label: reviewDistributionLabel(props.distributionLabel, row.stars),
      }))
    : [],
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockReviewsStyles({ layout: props.layout, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-reviews__layout">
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
      <div class="block-reviews__body">
        <div v-if="summary != null" class="block-reviews__summary">
          <div class="block-reviews__score">
            <p class="block-reviews__average" aria-hidden="true">{{ average }}</p>
            <ReviewRating
              :stars="reviewStars(summary.average, max)"
              :max="max"
              :label="reviewRatingLabel(ratingLabel, average, max)"
              size="lg"
            />
            <p v-if="summaryLabel != null" class="block-reviews__count text-default-body-medium">
              {{ summaryLabel }}
            </p>
          </div>
          <ul v-if="rows.length > 0" class="block-reviews__distribution">
            <li v-for="row in rows" :key="row.stars" class="block-reviews__row">
              <span class="block-reviews__row-label text-default-body-small" aria-hidden="true">{{
                row.label
              }}</span>
              <Meter
                class="block-reviews__bar"
                size="sm"
                :value="row.percent"
                :aria-label="row.label"
              />
              <span class="block-reviews__row-count text-default-body-small">{{ row.count }}</span>
            </li>
          </ul>
          <div v-if="slots.action" class="block-reviews__action"><slot name="action" /></div>
        </div>
        <!-- The list's column is drawn only when something goes in it. -->
        <div
          v-if="reviews.length > 0 || slots['no-reviews'] || slots.footer"
          class="block-reviews__main"
        >
          <ul v-if="reviews.length > 0" class="block-reviews__list">
            <li v-for="review in reviews" :key="reviewKey(review)" class="block-review">
              <article class="block-review__article">
                <div class="block-review__header">
                  <AvatarLabel
                    class="block-review__author"
                    :name="review.author.name"
                    :description="review.author.description"
                    :src="review.author.avatar"
                  />
                  <Tag
                    v-if="review.badge != null"
                    class="block-review__badge"
                    variant="neutral"
                    appearance="subtle"
                    size="sm"
                    >{{ review.badge }}</Tag
                  >
                </div>
                <div class="block-review__meta">
                  <ReviewRating
                    :stars="reviewStars(review.rating, max)"
                    :max="max"
                    :label="reviewRatingLabel(ratingLabel, reviewStars(review.rating, max), max)"
                    size="sm"
                  />
                  <time
                    v-if="review.date != null"
                    class="block-review__date text-default-body-small"
                    :datetime="review.dateTime"
                    >{{ review.date }}</time
                  >
                </div>
                <BlockHost
                  v-if="review.title != null"
                  :tag="`h${reviewLevel}`"
                  class="block-review__title text-strong-body-large"
                  >{{ review.title }}</BlockHost
                >
                <div class="block-review__body text-default-body-medium">
                  <p>{{ review.body }}</p>
                </div>
              </article>
            </li>
          </ul>
          <div v-else-if="slots['no-reviews']" class="block-reviews__empty">
            <slot name="no-reviews" />
          </div>
          <div v-if="slots.footer" class="block-reviews__footer"><slot name="footer" /></div>
        </div>
      </div>
    </div>
  </Section>
</template>
