<script setup lang="ts">
import { HeaderNav } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The links' icons are names, and the menu button's and the triggers' are
// glyphs, all drawn from the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
// The block draws `actions` twice, in the bar and at the sheet's foot, from
// this one slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <HeaderNav v-bind="$attrs as any">
    <template v-if="slots?.brand !== undefined" #brand
      ><ParitySlot name="brand" :text="slots.brand"
    /></template>
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
  </HeaderNav>
</template>
