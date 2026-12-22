<!--
  A cart: its lines, each with a quantity field and a remove button, over the
  order's sums and the button that goes to pay. In a Sheet from the edge, or
  as a section of a page. Slots: `trigger` (`drawer`), `actions` (`page`),
  `empty`, `note` and `footer`.

  The block holds no cart and does no sums. Every amount arrives as the text
  to show, and a change is reported by the line's id for the caller to make:
  `lineQuantityChange`, `lineRemove`. Once a removed line is gone, focus moves
  to the next line's remove button, or to the empty state. The drawer's popup
  is only rendered while open. React's Cart renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@ui-organized/vue";
import { CART_LABELS, blockCartStyles } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import CartBody from "./CartBody.vue";
import type { BlockHeadingLevel, CartProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
// `open` defaults to undefined: Vue casts an absent Boolean prop to false,
// which would read as controlled and closed.
const props = withDefaults(defineProps<CartProps>(), {
  variant: "drawer",
  headingLevel: 2,
  open: undefined,
  defaultOpen: false,
  quantityLabel: CART_LABELS.quantity,
  removeLabel: CART_LABELS.remove,
  compareAtLabel: CART_LABELS.compareAt,
  priceLabel: CART_LABELS.price,
  checkingOut: false,
  as: "section",
});
const emit = defineEmits<{
  "update:open": [open: boolean];
  openChange: [open: boolean];
  lineQuantityChange: [id: string, quantity: number];
  lineRemove: [id: string];
  checkout: [];
  continue: [];
}>();
const slots = defineSlots<{
  trigger?: () => unknown;
  actions?: () => unknown;
  empty?: () => unknown;
  note?: () => unknown;
  footer?: () => unknown;
}>();
useBlockSlots(["trigger", "actions", "empty", "note", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const drawer = computed(() => props.variant === "drawer");

const ownOpen = ref(props.defaultOpen);
const isOpen = computed(() => props.open ?? ownOpen.value);
function changeOpen(next: boolean) {
  if (props.open === undefined) ownOpen.value = next;
  emit("update:open", next);
  emit("openChange", next);
}

// The way back to the shop: a button closes a drawer first; a link is followed.
function onContinue(link: boolean) {
  if (!link && drawer.value) changeOpen(false);
  emit("continue");
}

// A drawer's lines sit under the Sheet's h2; a page's, a level below its heading.
const lineLevel = computed(
  () => (drawer.value ? 3 : Math.min(props.headingLevel + 1, 6)) as BlockHeadingLevel,
);

const className = computed(() => blockCartStyles({ variant: props.variant }));
const popup = computed(() => hostAttrs(attrs, className.value));
const host = computed(() =>
  hostAttrs(attrs, className.value, namedByCaller(attrs) ? {} : { "aria-labelledby": titleId }),
);

/** What the body is given, in the Sheet and in the section alike. */
const body = computed(() => ({
  lines: props.lines,
  summary: props.summary,
  level: lineLevel.value,
  quantityLabel: props.quantityLabel,
  removeLabel: props.removeLabel,
  compareAtLabel: props.compareAtLabel,
  priceLabel: props.priceLabel,
  checkoutLabel: props.checkoutLabel,
  checkoutHref: props.checkoutHref,
  checkoutTo: props.checkoutTo,
  checkingOut: props.checkingOut,
  continueLabel: props.continueLabel,
  continueHref: props.continueHref,
  continueTo: props.continueTo,
  statusLabel: props.statusLabel,
  linkAs: props.linkAs,
  onLineQuantityChange: (id: string, quantity: number) => emit("lineQuantityChange", id, quantity),
  onLineRemove: (id: string) => emit("lineRemove", id),
  onCheckout: () => emit("checkout"),
  onContinue,
}));
</script>

<template>
  <Sheet v-if="drawer" :open="isOpen" @open-change="changeOpen">
    <SheetTrigger v-if="slots.trigger" as-child><slot name="trigger" /></SheetTrigger>
    <SheetContent v-if="isOpen" side="end" size="md" v-bind="popup">
      <div class="block-cart__header">
        <SheetTitle>{{ title }}</SheetTitle>
        <SheetDescription v-if="description != null">{{ description }}</SheetDescription>
      </div>
      <CartBody v-bind="body">
        <template #empty><slot name="empty" /></template>
        <template v-if="slots.note" #note><slot name="note" /></template>
        <template v-if="slots.footer" #footer><slot name="footer" /></template>
      </CartBody>
    </SheetContent>
  </Sheet>
  <Section v-else :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-cart__layout">
      <BlockHeader
        :title-id="titleId"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div class="block-cart__body">
        <CartBody v-bind="body">
          <template #empty><slot name="empty" /></template>
          <template v-if="slots.note" #note><slot name="note" /></template>
          <template v-if="slots.footer" #footer><slot name="footer" /></template>
        </CartBody>
      </div>
    </div>
  </Section>
</template>
