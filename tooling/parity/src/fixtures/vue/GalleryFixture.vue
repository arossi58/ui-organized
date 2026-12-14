<script setup lang="ts">
import { Gallery } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The carousel's arrows and the lightbox's close button are glyphs, drawn from
// the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockGallery.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Gallery v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
  </Gallery>
</template>
