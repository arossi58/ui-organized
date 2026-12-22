<!--
  One product: its image, badges, title, rating, price and stock line, with an
  add button and a slot for more actions. Slot: `actions`.

  The card is an `<article>` whose title is a heading. A product with a link
  is one link, its title, stretched over the whole card; the buttons sit above
  it and still work. Every amount is the caller's text: the card formats
  nothing, and holds no cart. The add button reports the product's id and is
  described by the product's title, so a row of them reads apart. React's
  ProductCard renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Button, Card, Tag } from "@ui-organized/vue";
import { blockProductCardStyles } from "@ui-organized/blocks-core";
import { hostAttrs } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockLink from "../../internal/BlockLink.vue";
import ProductPrice from "../../internal/ProductPrice.vue";
import ProductRating from "../../internal/ProductRating.vue";
import type { ProductCardProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions"]);
const props = withDefaults(defineProps<ProductCardProps>(), {
  layout: "stacked",
  aspectRatio: "square",
  headingLevel: 3,
  adding: false,
  as: "article",
});
const emit = defineEmits<{ productAdd: [id: string] }>();
const slots = defineSlots<{ actions?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const linked = computed(
  () => props.product.href != null || (props.linkAs != null && props.product.to !== undefined),
);
const hasAdd = computed(() => props.addLabel != null);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockProductCardStyles({
      layout: props.layout,
      aspectRatio: props.aspectRatio,
      linked: linked.value,
      media: props.product.image != null,
    }),
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <Card padding="none" class="block-product-card__card">
      <div v-if="product.image != null" class="block-product-card__media">
        <img
          class="block-product-card__image"
          :src="product.image.src"
          :alt="product.image.alt"
          :width="product.image.width"
          :height="product.image.height"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="block-product-card__body">
        <ul
          v-if="product.badges != null && product.badges.length > 0"
          class="block-product-card__badges"
        >
          <li v-for="(badge, index) in product.badges" :key="`${index}-${badge.label}`">
            <Tag :variant="badge.variant ?? 'neutral'" size="sm">{{ badge.label }}</Tag>
          </li>
        </ul>
        <BlockHost
          :id="titleId"
          :tag="`h${headingLevel}`"
          class="block-product-card__title text-strong-body-large"
          ><BlockLink
            v-if="linked"
            class="block-product-card__link"
            :link="{
              id: product.id,
              label: product.title,
              href: product.href,
              to: product.to,
              onClick: product.onClick,
            }"
            :link-as="linkAs"
          /><template v-else>{{ product.title }}</template></BlockHost
        >
        <p
          v-if="product.description != null"
          class="block-product-card__description text-default-body-small"
        >
          {{ product.description }}
        </p>
        <ProductRating
          v-if="product.rating != null"
          :rating="product.rating"
          size="sm"
          :rating-label="ratingLabel"
          :reviews-label="reviewsLabel"
        />
        <ProductPrice
          :price="product.price"
          size="md"
          :price-label="priceLabel"
          :compare-at-label="compareAtLabel"
        />
        <p v-if="product.stock != null" class="block-product-card__stock text-default-body-small">
          {{ product.stock }}
        </p>
        <div v-if="hasAdd || slots.actions" class="block-product-card__actions">
          <template v-if="hasAdd">
            <Button
              v-if="product.unavailable === true"
              class="block-product-card__add"
              intent="secondary"
              size="sm"
              disabled
              :aria-describedby="titleId"
              >{{ unavailableLabel ?? addLabel }}</Button
            >
            <Button
              v-else
              class="block-product-card__add"
              size="sm"
              :loading="adding"
              :aria-describedby="titleId"
              @click="emit('productAdd', product.id)"
              >{{ addLabel }}</Button
            >
          </template>
          <div v-if="slots.actions" class="block-product-card__extra"><slot name="actions" /></div>
        </div>
      </div>
    </Card>
  </BlockHost>
</template>
