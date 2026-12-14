<script setup lang="ts">
import { OnboardingChecklist } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The chevron, check and close glyphs resolve through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockOnboardingChecklist.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <OnboardingChecklist v-bind="$attrs as any">
    <template v-if="slots?.complete !== undefined" #complete
      ><ParitySlot name="complete" :text="slots.complete"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </OnboardingChecklist>
</template>
