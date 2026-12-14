<script setup lang="ts">
import { ActivityFeed } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The items' icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` and `activatable` are the fixture's to read, never the block's: see
// blockActivityFeed.ts. `activatable` passes an item-activate listener that
// does nothing, which makes an item without an `href` a button.
defineProps<{ slots?: ParitySlots; activatable?: boolean }>();
const ignore = () => {};
</script>

<template>
  <ActivityFeed v-bind="$attrs as any" :on-item-activate="activatable ? ignore : undefined">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.empty !== undefined" #empty
      ><ParitySlot name="empty" :text="slots.empty"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </ActivityFeed>
</template>
