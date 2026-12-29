<!--
  The top of a product's page: its pictures, and beside them its name, price,
  options, quantity and the button that adds it to a cart. Slots: `actions`
  (beside the add button), `details` (under the buy box) and the default
  (below everything, across the section's width).

  The buy box is a form, so Enter in the quantity field adds to the cart; the
  submit is prevented and reported through `addToCart`. The block holds no
  cart and formats no money: the price is the text it is given, and a price or
  stock line that changes with the selection is the caller's to pass. React's
  ProductHeader renders the same markup.
-->
<script setup lang="ts">
import { computed, h, ref, useAttrs, useId, type FunctionalComponent } from "vue";
import { Button, Carousel, NumberField, Tag } from "@ui-organized/vue";
import {
  PRODUCT_MAX_QUANTITY,
  blockProductHeaderStyles,
  clampQuantity,
  defaultProductSelection,
  productHeaderFocusFallback,
  productImageKey,
  productImageLabel,
} from "@ui-organized/blocks-core";
import { useFocusFallback } from "../../internal/focus.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { keyedParts } from "../../internal/keyed.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import ProductPrice from "../../internal/ProductPrice.vue";
import ProductRating from "../../internal/ProductRating.vue";
import Section from "../Section/Section.vue";
import ProductOption from "./ProductOption.vue";
import type {
  ProductHeaderAddToCart,
  ProductHeaderImage,
  ProductHeaderProps,
  ProductHeaderSelection,
} from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
// `quantity` defaults to undefined so it reads as uncontrolled when left out.
const props = withDefaults(defineProps<ProductHeaderProps>(), {
  headingLevel: 1,
  images: () => [],
  galleryLabel: "Product images",
  imageLabel: "Show image {index} of {count}",
  mediaPosition: "start",
  badges: () => [],
  unavailable: false,
  options: () => [],
  quantity: undefined,
  defaultQuantity: 1,
  maxQuantity: PRODUCT_MAX_QUANTITY,
  showQuantity: true,
  adding: false,
  as: "section",
});
const emit = defineEmits<{
  "update:selection": [selection: ProductHeaderSelection];
  selectionChange: [selection: ProductHeaderSelection];
  "update:quantity": [quantity: number];
  quantityChange: [quantity: number];
  addToCart: [order: ProductHeaderAddToCart];
}>();
const slots = defineSlots<{
  actions?: () => unknown;
  details?: () => unknown;
  default?: () => unknown;
}>();
useBlockSlots(["actions", "details", "default"]);
const attrs = useAttrs();
const titleId = useId();
// Next disables itself on the last picture and Previous on the first, each
// with focus still on it: focus goes to the other one.
useFocusFallback(productHeaderFocusFallback);

// The gallery's page: the carousel's, and the thumbnail marked as shown.
const page = ref(0);
const shown = computed(() => Math.min(page.value, Math.max(props.images.length - 1, 0)));

const ownSelection = ref<ProductHeaderSelection>(props.defaultSelection ?? {});
// Whatever is held, an option always shows a value it lists.
const chosen = computed(() =>
  defaultProductSelection(props.options, props.selection ?? ownSelection.value),
);
function choose(name: string, value: string) {
  if (chosen.value[name] === value) return;
  const next = { ...chosen.value, [name]: value };
  if (props.selection === undefined) ownSelection.value = next;
  emit("update:selection", next);
  emit("selectionChange", next);
}

const ownQuantity = ref(props.defaultQuantity);
// An emptied field stays empty while it is typed in; the quantity is the last
// number it held.
const emptied = ref(false);
const count = computed(() => clampQuantity(props.quantity ?? ownQuantity.value, props.maxQuantity));
function changeQuantity(next: number | null) {
  if (next == null || Number.isNaN(next)) {
    emptied.value = true;
    return;
  }
  emptied.value = false;
  const held = clampQuantity(next, props.maxQuantity);
  if (held === count.value) return;
  if (props.quantity === undefined) ownQuantity.value = held;
  emit("update:quantity", held);
  emit("quantityChange", held);
}

function submit() {
  if (props.unavailable || props.adding) return;
  emit("addToCart", { selection: chosen.value, quantity: count.value });
}

/** A picture. Lazy, with its `width` and `height` holding its space until it loads. */
const picture = (image: ProductHeaderImage) =>
  h("img", {
    class: "block-product-header__image",
    src: image.src,
    alt: image.alt,
    width: image.width,
    height: image.height,
    loading: "lazy",
    decoding: "async",
  });

// A carousel takes each slide's content as a component, kept by the image's
// key, so equal images in new objects redraw a slide and never remount it.
const slideParts = keyedParts(() => props.images, productImageKey, { content: picture });
const slides = computed(() =>
  slideParts.value.map(({ item, index, parts }) => ({
    id: productImageKey(item, index),
    content: parts.content,
  })),
);
const Single: FunctionalComponent = () => picture(props.images[0]!);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockProductHeaderStyles({ mediaPosition: props.mediaPosition }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-product-header__layout">
      <div v-if="images.length > 0" class="block-product-header__media">
        <template v-if="images.length > 1">
          <Carousel
            class="block-product-header__carousel"
            :label="galleryLabel"
            :page="shown"
            :show-indicators="false"
            :slides="slides"
            @page-change="(next: number) => (page = next)"
          />
          <ul class="block-product-header__thumbs">
            <li
              v-for="(image, index) in images"
              :key="productImageKey(image, index)"
              class="block-product-header__thumb"
            >
              <button
                type="button"
                class="block-product-header__thumb-button"
                :aria-label="productImageLabel(imageLabel, index, images.length)"
                :aria-current="index === shown ? 'true' : undefined"
                @click="page = index"
              >
                <!-- The button is named by its position; the picture is the large one's. -->
                <img
                  class="block-product-header__thumb-image"
                  :src="image.src"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </li>
          </ul>
        </template>
        <Single v-else />
      </div>
      <div class="block-product-header__info">
        <ul v-if="badges.length > 0" class="block-product-header__badges">
          <li
            v-for="(badge, index) in badges"
            :key="`${index}:${badge.label}`"
            class="block-product-header__badge"
          >
            <Tag :variant="badge.variant ?? 'neutral'" appearance="subtle" size="sm">{{
              badge.label
            }}</Tag>
          </li>
        </ul>
        <BlockHeader
          :title-id="titleId"
          align="start"
          :title="title"
          :description="description"
          :heading-level="headingLevel"
        />
        <ProductRating
          v-if="rating != null"
          :rating="rating"
          size="md"
          :rating-label="ratingLabel"
          :reviews-label="reviewsLabel"
          :href="ratingHref"
          :to="ratingTo"
          :link-as="linkAs"
        />
        <ProductPrice
          :price="price"
          size="lg"
          :price-label="priceLabel"
          :compare-at-label="compareAtLabel"
        />
        <p v-if="stock != null" class="block-product-header__stock text-default-body-medium">
          {{ stock }}
        </p>
        <form class="block-product-header__buy" @submit.prevent="submit">
          <div v-if="options.length > 0" class="block-product-header__options">
            <ProductOption
              v-for="option in options"
              :key="option.name"
              :option="option"
              :value="chosen[option.name]"
              :disabled="unavailable"
              @choose="(value: string) => choose(option.name, value)"
            />
          </div>
          <div class="block-product-header__purchase">
            <NumberField
              v-if="showQuantity"
              class="block-product-header__quantity"
              :label="quantityLabel"
              size="lg"
              :model-value="emptied ? null : count"
              :min="1"
              :max="clampQuantity(maxQuantity, maxQuantity)"
              :disabled="unavailable"
              @value-change="changeQuantity"
            />
            <div class="block-product-header__actions">
              <Button
                type="submit"
                size="lg"
                class="block-product-header__add"
                :disabled="unavailable"
                :loading="adding && !unavailable"
                >{{ unavailable ? unavailableLabel : addLabel }}</Button
              >
              <slot name="actions" />
            </div>
          </div>
        </form>
        <div v-if="slots.details" class="block-product-header__details">
          <slot name="details" />
        </div>
      </div>
    </div>
    <div v-if="slots.default" class="block-product-header__extra"><slot /></div>
  </Section>
</template>
