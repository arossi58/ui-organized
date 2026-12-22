<!--
  A heading and a toolbar over a list of products: equal cards, or a row each.
  Slots: `actions`, `toolbar`, `no-products` (in place of the list when
  `products` is empty), `footer`, and `product-actions`, scoped with
  `{ product, index }`, for each product that has `actions`.

  The products are a list, so a screen reader hears how many there are, and
  each is a ProductCard whose title is a heading one level below the
  section's. The toolbar holds the caller's count, a slot and a sort Select.
  The count is plain text unless `announceCount` makes it a live region, for a
  page where nothing else (a CategoryFilters, say) announces the result. The
  block shows the products it is given: it doesn't fetch, sort, page or filter
  them, and it reports the chosen order rather than applying it. React's
  ProductGrid renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Select } from "@ui-organized/vue";
import {
  blockGridStyles,
  blockProductGridStyles,
  cx,
  productGridCardLayout,
  productGridCardLevel,
  productGridColumns,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import ProductCard from "../ProductCard/ProductCard.vue";
import Section from "../Section/Section.vue";
import type { ProductGridProduct, ProductGridProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ProductGridProps>(), {
  headingLevel: 2,
  variant: "grid",
  aspectRatio: "square",
  announceCount: false,
  as: "section",
});
const emit = defineEmits<{
  productAdd: [id: string];
  "update:sortValue": [value: string];
  sortChange: [value: string];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    toolbar?: () => unknown;
    "product-actions"?: (scope: { product: ProductGridProduct; index: number }) => unknown;
    "no-products"?: () => unknown;
    footer?: () => unknown;
  }>
>();
useBlockSlots(["actions", "toolbar", "product-actions", "no-products", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
const cardLevel = computed(() => productGridCardLevel(props.headingLevel, hasTitle.value));
const cardLayout = computed(() => productGridCardLayout(props.variant));

function onSortChange(value: string) {
  emit("update:sortValue", value);
  emit("sortChange", value);
}

const host = computed(() =>
  hostAttrs(
    attrs,
    blockProductGridStyles({ variant: props.variant }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    props.variant !== "list" &&
      blockGridStyles({ columns: productGridColumns(props.columns), gap: "md" }),
    "block-product-grid__list",
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-product-grid__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div class="block-product-grid__body">
        <div
          v-if="countLabel != null || slots.toolbar || sort != null"
          class="block-product-grid__toolbar"
        >
          <p
            v-if="countLabel != null"
            class="block-product-grid__count text-default-body-medium"
            :role="announceCount ? 'status' : undefined"
          >
            {{ countLabel }}
          </p>
          <div v-if="slots.toolbar || sort != null" class="block-product-grid__tools">
            <div v-if="slots.toolbar" class="block-product-grid__toolbar-slot">
              <slot name="toolbar" />
            </div>
            <div v-if="sort != null" class="block-product-grid__sort">
              <Select
                size="sm"
                :label="sort.label"
                :options="sort.options"
                :model-value="sortValue"
                :default-value="defaultSortValue"
                @value-change="onSortChange"
              />
            </div>
          </div>
        </div>
        <ul v-if="products.length > 0" :class="listClass">
          <li
            v-for="(product, index) in products"
            :key="product.id"
            class="block-product-grid__item"
          >
            <ProductCard
              :product="product"
              :layout="cardLayout"
              :aspect-ratio="aspectRatio"
              :heading-level="cardLevel"
              :add-label="addLabel"
              :unavailable-label="unavailableLabel"
              :adding="addingId != null && addingId === product.id"
              :rating-label="ratingLabel"
              :reviews-label="reviewsLabel"
              :compare-at-label="compareAtLabel"
              :price-label="priceLabel"
              :link-as="linkAs"
              @product-add="(id: string) => emit('productAdd', id)"
            >
              <template v-if="product.actions != null && slots['product-actions']" #actions
                ><slot name="product-actions" :product="product" :index="index"
              /></template>
            </ProductCard>
          </li>
        </ul>
        <div v-else-if="slots['no-products']" class="block-product-grid__empty">
          <slot name="no-products" />
        </div>
      </div>
      <div v-if="slots.footer" class="block-product-grid__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
