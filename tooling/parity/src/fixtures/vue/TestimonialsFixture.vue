<script setup lang="ts">
import { Testimonials } from "@ui-organized/vue-blocks";
import type { ParityTestimonial } from "../../../browser/fixtures/blockInteractive.js";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The stars, the carousel's arrows and the marquee's button are glyphs, drawn
// from the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
// Each item's `logo` stays on it; the block runs `#item-logo` only for the
// items that have one.
defineProps<{ slots?: ParitySlots; items: ParityTestimonial[] }>();
</script>

<template>
  <Testimonials v-bind="$attrs as any" :items="items">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
    <template #item-logo="{ item }"
      ><ParitySlot name="item-logo" :text="(item as ParityTestimonial).logo!"
    /></template>
  </Testimonials>
</template>
