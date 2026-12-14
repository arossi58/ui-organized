<script setup lang="ts">
import { StatusPage } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The icon is a name or the status's system glyph, both resolved through the
// stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockStatusPage.ts.
// React's `children` is the default slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <StatusPage v-bind="$attrs as any">
    <template v-if="slots?.children !== undefined" #default
      ><ParitySlot name="children" :text="slots.children"
    /></template>
    <template v-if="slots?.media !== undefined" #media
      ><ParitySlot name="media" :text="slots.media"
    /></template>
  </StatusPage>
</template>
