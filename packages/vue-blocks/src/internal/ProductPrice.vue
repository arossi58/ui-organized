<!--
  A price, as ProductCard, ProductHeader, Cart and Checkout draw it: the
  amount, the price it was (struck through) and a note. Beside a `compareAt`,
  each amount carries hidden words ("Now", "Was") around it, so the two are
  told apart by more than a line through one of them, and each amount is
  written once. An empty part of a label draws no span.

  The block's own class falls through to the root, after the shared ones.
  React's blocks share the same piece (internal/product.tsx, `ProductPrice`).
-->
<script setup lang="ts">
import { computed } from "vue";
import {
  PRODUCT_LABELS,
  blockProductPriceStyles,
  productPriceLabelParts,
  productPriceReduced,
  type BlockProductPriceData,
} from "@ui-organized/blocks-core";

const props = withDefaults(
  defineProps<{
    price: BlockProductPriceData;
    /** The size of its type: a cart line's (`sm`), a card's (`md`) or a product page's (`lg`). */
    size: "sm" | "md" | "lg";
    /** Read with the price beside a struck-through one. `{price}` is the price. */
    priceLabel?: string;
    /** Read with a struck-through price. `{price}` is the old price. */
    compareAtLabel?: string;
  }>(),
  { priceLabel: PRODUCT_LABELS.price, compareAtLabel: PRODUCT_LABELS.compareAt },
);

const reduced = computed(() => productPriceReduced(props.price));
const now = computed(() => productPriceLabelParts(props.priceLabel));
const was = computed(() => productPriceLabelParts(props.compareAtLabel));
</script>

<template>
  <p :class="blockProductPriceStyles({ size })">
    <span class="block-product__amount"
      ><span v-if="reduced && now.before !== ''" class="block-product__sr">{{ now.before }}</span
      >{{ price.amount
      }}<span v-if="reduced && now.after !== ''" class="block-product__sr">{{
        now.after
      }}</span></span
    >
    <s v-if="reduced" class="block-product__compare"
      ><span v-if="was.before !== ''" class="block-product__sr">{{ was.before }}</span
      >{{ price.compareAt
      }}<span v-if="was.after !== ''" class="block-product__sr">{{ was.after }}</span></s
    >
    <span v-if="price.note != null" class="block-product__note">{{ price.note }}</span>
  </p>
</template>
