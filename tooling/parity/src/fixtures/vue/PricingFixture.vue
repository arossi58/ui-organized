<script setup lang="ts">
import { Pricing } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// Each feature's check is a glyph, drawn from the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Pricing v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </Pricing>
</template>
