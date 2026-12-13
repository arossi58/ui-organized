<script setup lang="ts">
import { CallToAction } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <CallToAction v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.form !== undefined" #form
      ><ParitySlot name="form" :text="slots.form"
    /></template>
    <template v-if="slots?.media !== undefined" #media
      ><ParitySlot name="media" :text="slots.media"
    /></template>
  </CallToAction>
</template>
