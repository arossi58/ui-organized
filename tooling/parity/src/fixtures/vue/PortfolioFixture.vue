<script setup lang="ts">
import { Portfolio } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockPortfolio.ts.
// React's `noResults` is the `no-results` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Portfolio v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.noResults !== undefined" #no-results
      ><ParitySlot name="noResults" :text="slots.noResults"
    /></template>
  </Portfolio>
</template>
