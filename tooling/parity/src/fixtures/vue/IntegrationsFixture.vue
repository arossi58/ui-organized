<script setup lang="ts">
import { Integrations } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import type { ParityIntegrationItem } from "../../../browser/fixtures/blockIntegrations.js";
import ParitySlot from "./ParitySlot.vue";
// The items' icons are names, resolved through the stub icon set; so are the
// search box's glyphs.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockIntegrations.ts.
// React's `noResults` is the `no-results` slot. Each item's `logo` stays on
// it; the block runs `#item-logo` only for the items that have one.
defineProps<{ slots?: ParitySlots; items: ParityIntegrationItem[] }>();
</script>

<template>
  <Integrations v-bind="$attrs as any" :items="items">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.noResults !== undefined" #no-results
      ><ParitySlot name="noResults" :text="slots.noResults"
    /></template>
    <template #item-logo="{ item }"
      ><ParitySlot name="item-logo" :text="(item as ParityIntegrationItem).logo!"
    /></template>
  </Integrations>
</template>
