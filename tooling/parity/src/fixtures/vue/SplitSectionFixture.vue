<script setup lang="ts">
import { SplitSection } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <SplitSection v-bind="$attrs as any">
    <template v-if="slots?.media !== undefined" #media
      ><ParitySlot name="media" :text="slots.media"
    /></template>
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
  </SplitSection>
</template>
