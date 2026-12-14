<script setup lang="ts">
import { DashboardPanel } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// Icons are names or system glyphs, both resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockDashboardPanel.ts. React's `children` is the default slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <DashboardPanel v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
    <template v-if="slots?.loading !== undefined" #loading
      ><ParitySlot name="loading" :text="slots.loading"
    /></template>
    <template v-if="slots?.empty !== undefined" #empty
      ><ParitySlot name="empty" :text="slots.empty"
    /></template>
    <template v-if="slots?.error !== undefined" #error
      ><ParitySlot name="error" :text="slots.error"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </DashboardPanel>
</template>
