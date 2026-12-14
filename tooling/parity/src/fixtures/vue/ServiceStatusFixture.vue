<script setup lang="ts">
import { ServiceStatus } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The states' icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockServiceStatus.ts. React's `noIncidents` is the `no-incidents` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <ServiceStatus v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.noIncidents !== undefined" #no-incidents
      ><ParitySlot name="noIncidents" :text="slots.noIncidents"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </ServiceStatus>
</template>
