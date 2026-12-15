<script setup lang="ts">
import { Careers } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The Select's chevron and check are glyphs, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockCareers.ts.
// React's `noJobs` is the `no-jobs` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Careers v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.noJobs !== undefined" #no-jobs
      ><ParitySlot name="noJobs" :text="slots.noJobs"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </Careers>
</template>
