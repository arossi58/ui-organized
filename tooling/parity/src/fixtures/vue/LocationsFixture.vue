<script setup lang="ts">
import { Locations } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockLocations.ts.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <Locations v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.map !== undefined" #map
      ><ParitySlot name="map" :text="slots.map"
    /></template>
  </Locations>
</template>
