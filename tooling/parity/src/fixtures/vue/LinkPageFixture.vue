<script setup lang="ts">
import { LinkPage } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The links' icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockLinkPage.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <LinkPage v-bind="$attrs as any">
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </LinkPage>
</template>
