<!--
  What a Cart holds, in its Sheet or in its section: the lines, each with a
  quantity field and a remove button, over the order's sums and the buttons;
  or the empty state. Slots: `empty`, `note` and `footer`.

  Once a removed line has left `lines`, focus moves to the next line's remove
  button, or to the empty state.
-->
<script setup lang="ts">
import { ref, watch } from "vue";
import { Button, internalGlyph as glyph } from "@ui-organized/vue";
import {
  formatCartLabel,
  nextCartFocus,
  type BlockOrderSummaryData,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockLink from "../../internal/BlockLink.vue";
import OrderSummary from "../../internal/OrderSummary.vue";
import ProductPrice from "../../internal/ProductPrice.vue";
import CartQuantity from "./CartQuantity.vue";
import type { BlockHeadingLevel, BlockLinkAs, CartLine } from "../../types.js";

/** What the empty state's first tab stop may be. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  lines: CartLine[];
  summary?: BlockOrderSummaryData;
  /** The heading level of each line's title. */
  level: BlockHeadingLevel;
  quantityLabel: string;
  removeLabel: string;
  compareAtLabel: string;
  priceLabel: string;
  checkoutLabel: string;
  checkoutHref?: string;
  checkoutTo?: string | object;
  checkingOut: boolean;
  continueLabel?: string;
  continueHref?: string;
  continueTo?: string | object;
  statusLabel?: string;
  linkAs?: BlockLinkAs;
}>();
const emit = defineEmits<{
  lineQuantityChange: [id: string, quantity: number];
  lineRemove: [id: string];
  checkout: [];
  /** `link` says whether it was a link that was followed, or a button that was pressed. */
  continue: [link: boolean];
}>();
const slots = defineSlots<{
  empty?: () => unknown;
  note?: () => unknown;
  footer?: () => unknown;
}>();

const linked = (href: string | undefined, to: string | object | undefined) =>
  href != null || (props.linkAs != null && to !== undefined);

// Where focus goes once a removed line has left `lines`: decided when the
// button is pressed, while the line's neighbours are still known.
const main = ref<HTMLDivElement | null>(null);
const emptyRegion = ref<HTMLDivElement | null>(null);
let pending: { removed: string; next: string | null } | null = null;
watch(
  () => props.lines.map((line) => line.id),
  (ids) => {
    const move = pending;
    if (move == null || ids.includes(move.removed)) return;
    pending = null;
    const buttons = [
      ...(main.value?.querySelectorAll<HTMLElement>("[data-cart-line] .block-cart__remove") ?? []),
    ];
    const target =
      buttons.find(
        (button) => button.closest<HTMLElement>("[data-cart-line]")?.dataset.cartLine === move.next,
      ) ?? buttons[0];
    if (target != null) {
      target.focus();
      return;
    }
    const region = emptyRegion.value;
    (region?.querySelector<HTMLElement>(FOCUSABLE) ?? region)?.focus();
  },
  { flush: "post" },
);

function remove(id: string) {
  pending = { removed: id, next: nextCartFocus(props.lines, id) };
  emit("lineRemove", id);
}
</script>

<template>
  <template v-if="lines.length > 0">
    <div ref="main" class="block-cart__main">
      <ul class="block-cart__lines">
        <li v-for="line in lines" :key="line.id" class="block-cart__line" :data-cart-line="line.id">
          <div v-if="line.image != null" class="block-cart__media">
            <img
              class="block-cart__image"
              :src="line.image.src"
              :alt="line.image.alt"
              :width="line.image.width"
              :height="line.image.height"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="block-cart__text">
            <BlockHost :tag="`h${level}`" class="block-cart__title text-emphasis-body-medium"
              ><BlockLink
                v-if="linked(line.href, line.to)"
                class="block-cart__link"
                :link="{ label: line.title, href: line.href, to: line.to }"
                :link-as="linkAs"
              /><template v-else>{{ line.title }}</template></BlockHost
            >
            <p
              v-if="line.description != null"
              class="block-cart__description text-default-body-small"
            >
              {{ line.description }}
            </p>
            <p v-if="line.note != null" class="block-cart__note text-default-body-small">
              {{ line.note }}
            </p>
          </div>
          <ProductPrice
            v-if="line.total != null"
            :price="line.price"
            size="sm"
            class="block-cart__unit text-default-body-medium"
            :price-label="priceLabel"
            :compare-at-label="compareAtLabel"
          />
          <div class="block-cart__controls">
            <CartQuantity
              :line="line"
              :label="formatCartLabel(quantityLabel, { title: line.title })"
              @quantity-change="
                (id: string, quantity: number) => emit('lineQuantityChange', id, quantity)
              "
            />
            <Button
              intent="ghost"
              size="sm"
              :icon="glyph('trash')"
              :aria-label="formatCartLabel(removeLabel, { title: line.title })"
              class="block-cart__remove"
              @click="remove(line.id)"
            />
          </div>
          <p v-if="line.total != null" class="block-cart__money text-emphasis-body-medium">
            {{ line.total }}
          </p>
          <ProductPrice
            v-else
            :price="line.price"
            size="sm"
            class="block-cart__money text-emphasis-body-medium"
            :price-label="priceLabel"
            :compare-at-label="compareAtLabel"
          />
        </li>
      </ul>
    </div>
    <div class="block-cart__aside">
      <div v-if="slots.note" class="block-cart__note-slot"><slot name="note" /></div>
      <OrderSummary v-if="summary != null" :summary="summary" />
      <div class="block-cart__actions">
        <BlockLink
          v-if="linked(checkoutHref, checkoutTo)"
          class="block-cart__checkout"
          intent="primary"
          :loading="checkingOut"
          :link="{
            label: checkoutLabel,
            href: checkoutHref,
            to: checkoutTo,
            onClick: () => emit('checkout'),
          }"
          :link-as="linkAs"
        />
        <Button
          v-else
          class="block-cart__checkout"
          :loading="checkingOut"
          @click="emit('checkout')"
          >{{ checkoutLabel }}</Button
        >
        <template v-if="continueLabel != null">
          <BlockLink
            v-if="linked(continueHref, continueTo)"
            class="block-cart__continue"
            intent="secondary"
            :link="{
              label: continueLabel,
              href: continueHref,
              to: continueTo,
              onClick: () => emit('continue', true),
            }"
            :link-as="linkAs"
          />
          <Button
            v-else
            intent="secondary"
            class="block-cart__continue"
            @click="emit('continue', false)"
            >{{ continueLabel }}</Button
          >
        </template>
      </div>
      <div v-if="slots.footer" class="block-cart__footer"><slot name="footer" /></div>
    </div>
  </template>
  <div v-else ref="emptyRegion" class="block-cart__empty" tabindex="-1"><slot name="empty" /></div>
  <p class="block-cart__status" role="status">{{ statusLabel }}</p>
</template>
