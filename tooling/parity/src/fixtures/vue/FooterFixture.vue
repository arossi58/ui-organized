<script setup lang="ts">
import { Footer } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
// `tagline` and `legal` are text, so they reach the block as props.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Footer v-bind="$attrs as any">
    <template v-if="slots?.brand !== undefined" #brand
      ><ParitySlot name="brand" :text="slots.brand"
    /></template>
    <template v-if="slots?.newsletter !== undefined" #newsletter
      ><ParitySlot name="newsletter" :text="slots.newsletter"
    /></template>
    <template v-if="slots?.social !== undefined" #social
      ><ParitySlot name="social" :text="slots.social"
    /></template>
  </Footer>
</template>
