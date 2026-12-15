<script setup lang="ts">
import { Reviews } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The stars are a glyph, drawn from the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockReviews.ts.
// React's `noReviews` is the `no-reviews` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Reviews v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.action !== undefined" #action
      ><ParitySlot name="action" :text="slots.action"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template v-if="slots?.noReviews !== undefined" #no-reviews
      ><ParitySlot name="noReviews" :text="slots.noReviews"
    /></template>
  </Reviews>
</template>
