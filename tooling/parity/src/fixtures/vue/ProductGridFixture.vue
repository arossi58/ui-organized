<script setup lang="ts">
import { ProductGrid } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { ParityProduct } from "../../../browser/fixtures/blockProductGrid.js";
import ParitySlot from "./ParitySlot.vue";
// The sort Select's chevron is a glyph, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockProductGrid.ts.
// React's `noProducts` is the `no-products` slot. Each product's `actions`
// stays on it; the block runs `#product-actions` only for the products that
// have one.
defineProps<{ slots?: ParitySlots; products: ParityProduct[] }>();
</script>

<template>
  <ProductGrid v-bind="$attrs as any" :products="products">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.toolbar !== undefined" #toolbar
      ><ParitySlot name="toolbar" :text="slots.toolbar"
    /></template>
    <template v-if="slots?.noProducts !== undefined" #no-products
      ><ParitySlot name="noProducts" :text="slots.noProducts"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template #product-actions="{ product }"
      ><ParitySlot name="item-actions" :text="(product as ParityProduct).actions!"
    /></template>
  </ProductGrid>
</template>
