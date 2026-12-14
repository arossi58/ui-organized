<script setup lang="ts">
import { EventCalendar } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import { EVENT_CALENDAR_FORMATS } from "../../../browser/fixtures/blockEventCalendar.js";
import ParitySlot from "./ParitySlot.vue";
// The previous and next glyphs resolve through the stub icon set.
import "./vueIcons.js";
// `slots`, `activatable` and `slotsActivatable` are the fixture's to read,
// never the block's: see blockEventCalendar.ts. The formatters are that
// file's, passed by every fixture; `activatable` and `slotsActivatable` pass
// an event-activate and a slot-activate listener that do nothing. The `event`
// slot stands for `event-content`, drawn the same for every event.
defineProps<{ slots?: ParitySlots; activatable?: boolean; slotsActivatable?: boolean }>();
const ignore = () => {};
</script>

<template>
  <EventCalendar
    v-bind="{ ...($attrs as any), ...EVENT_CALENDAR_FORMATS }"
    :on-event-activate="activatable ? ignore : undefined"
    :on-slot-activate="slotsActivatable ? ignore : undefined"
  >
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.event !== undefined" #event-content
      ><ParitySlot name="event" :text="slots.event"
    /></template>
  </EventCalendar>
</template>
