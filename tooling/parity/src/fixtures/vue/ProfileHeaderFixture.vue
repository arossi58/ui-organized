<script setup lang="ts">
import { ProfileHeader } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// Icons are names or system glyphs, both resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see
// blockProfileHeader.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <ProfileHeader v-bind="$attrs as any">
    <template v-if="slots?.cover !== undefined" #cover
      ><ParitySlot name="cover" :text="slots.cover"
    /></template>
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.tabs !== undefined" #tabs
      ><ParitySlot name="tabs" :text="slots.tabs"
    /></template>
  </ProfileHeader>
</template>
