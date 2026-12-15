<script setup lang="ts">
import { CollectionHeader } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The search's icons are names, resolved through the stub icon set.
import "./vueIcons.js";
// `slots` is the fixture's to read, never the block's: see blockCollectionHeader.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <CollectionHeader v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.featured !== undefined" #featured
      ><ParitySlot name="featured" :text="slots.featured"
    /></template>
  </CollectionHeader>
</template>
