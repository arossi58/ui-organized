<script setup lang="ts">
import { PageLoader } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockPageLoader.ts.
// React's `children` is the default slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <PageLoader v-bind="$attrs as any">
    <template v-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
  </PageLoader>
</template>
