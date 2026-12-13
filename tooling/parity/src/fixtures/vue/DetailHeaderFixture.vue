<script setup lang="ts">
import { DetailHeader } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The trail's chevron is a glyph, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockDetailHeader.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <DetailHeader v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.media !== undefined" #media
      ><ParitySlot name="media" :text="slots.media"
    /></template>
  </DetailHeader>
</template>
