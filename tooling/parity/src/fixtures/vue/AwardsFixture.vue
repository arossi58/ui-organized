<script setup lang="ts">
import { Awards } from "@ui-organized/vue-blocks";
import type { ParityAwardItem } from "../../../browser/fixtures/blockAwards.js";
import ParitySlot from "./ParitySlot.vue";
// Each item's `logo` stays on it; the block runs `#item-logo` only for the
// items that have one: see blockAwards.ts.
defineProps<{ items: ParityAwardItem[] }>();
</script>

<template>
  <Awards v-bind="$attrs as any" :items="items">
    <template #item-logo="{ item }"
      ><ParitySlot name="item-logo" :text="(item as ParityAwardItem).logo!"
    /></template>
  </Awards>
</template>
