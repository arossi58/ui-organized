<script setup lang="ts">
import { FeatureGrid } from "@ui-organized/vue-blocks";
import type { ParityFeatureItem, ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The items' icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
// Each item's `media` stays on it; the block runs `#item-media` only for the
// items that have one.
defineProps<{ slots?: ParitySlots; items: ParityFeatureItem[] }>();
</script>

<template>
  <FeatureGrid v-bind="$attrs as any" :items="items">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template #item-media="{ item }"
      ><ParitySlot name="item-media" :text="(item as ParityFeatureItem).media!"
    /></template>
  </FeatureGrid>
</template>
