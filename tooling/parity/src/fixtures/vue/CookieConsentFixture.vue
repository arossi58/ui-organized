<script setup lang="ts">
import { CookieConsent } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The preferences dialog's close glyph, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockCookieConsent.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <CookieConsent v-bind="$attrs as any">
    <template v-if="slots?.message !== undefined" #message
      ><ParitySlot name="message" :text="slots.message"
    /></template>
  </CookieConsent>
</template>
