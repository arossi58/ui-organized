<script setup lang="ts">
import { Events } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockEvents.ts.
// React's `noEvents` is the `no-events` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Events v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.noEvents !== undefined" #no-events
      ><ParitySlot name="noEvents" :text="slots.noEvents"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </Events>
</template>
