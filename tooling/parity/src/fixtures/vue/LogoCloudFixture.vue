<script setup lang="ts">
import { LogoCloud } from "@ui-organized/vue-blocks";
import type { ParityLogo } from "../../../browser/fixtures/blockInteractive.js";
import ParitySlot from "./ParitySlot.vue";
// The marquee's pause button is a glyph, drawn from the stub icon set.
import "./vueIcons.js";
// Every logo has a `logo`, which stays on it and is drawn by `#item-logo`, in
// every copy a marquee draws: see blockMarketing.ts. With `asData` there is no
// `#item-logo`, and the block draws the string itself.
defineProps<{ logos: ParityLogo[]; asData?: boolean }>();
</script>

<template>
  <LogoCloud v-bind="$attrs as any" :logos="logos">
    <template v-if="!asData" #item-logo="{ item }"
      ><ParitySlot name="item-logo" :text="(item as ParityLogo).logo"
    /></template>
  </LogoCloud>
</template>
