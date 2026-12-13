<script setup lang="ts">
import { Team } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The links' icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockTeam.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Team v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.invite !== undefined" #invite
      ><ParitySlot name="invite" :text="slots.invite"
    /></template>
  </Team>
</template>
