<script setup lang="ts">
import { FeatureTabs } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { ParityFeatureTabsItem } from "../../../browser/fixtures/blockFeatureTabs.js";
import ParitySlot from "./ParitySlot.vue";
// The items' icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockFeatureTabs.ts.
// Each item's `media` stays on it; the block runs `#item-media` only for the
// items that have one.
defineProps<{ slots?: ParitySlots; items: ParityFeatureTabsItem[] }>();
</script>

<template>
  <FeatureTabs v-bind="$attrs as any" :items="items">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template #item-media="{ item }"
      ><ParitySlot name="item-media" :text="(item as ParityFeatureTabsItem).media!"
    /></template>
  </FeatureTabs>
</template>
