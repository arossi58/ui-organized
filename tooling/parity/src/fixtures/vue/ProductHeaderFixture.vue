<script setup lang="ts">
import { ProductHeader } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The carousel's arrows, the quantity's steppers and the Select's chevron are
// glyphs, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockProductHeader.ts. React's `children` is the default slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <ProductHeader v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.details !== undefined" #details
      ><ParitySlot name="details" :text="slots.details"
    /></template>
    <template v-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
  </ProductHeader>
</template>
