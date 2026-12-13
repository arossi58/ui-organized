<script setup lang="ts">
import { ProductCard } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockProductCard.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <ProductCard v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
  </ProductCard>
</template>
