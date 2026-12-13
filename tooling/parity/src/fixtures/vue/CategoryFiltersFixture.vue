<script setup lang="ts">
import { CategoryFilters } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The accordion's chevrons, the checkboxes' ticks and the chips' remove
// buttons are glyphs, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockCategoryFilters.ts. React's `children` is the default slot, and its
// `className` arrives as `class`, which falls through to the block's root.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <CategoryFilters v-bind="$attrs as any">
    <template v-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
  </CategoryFilters>
</template>
