<!--
  A day's date: its full name said, its number drawn. A button that reports
  the day when the page listens for `slotActivate`, and text otherwise.
-->
<script setup lang="ts">
import { computed } from "vue";
import { calendarDatePart } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import type { CalendarShared } from "./shared.js";

const props = defineProps<{ day: string; shared: CalendarShared; empty: boolean }>();

const isToday = computed(
  () => props.shared.today != null && calendarDatePart(props.shared.today) === props.day,
);
const said = computed(() =>
  props.empty && props.shared.noEventsLabel != null
    ? `${props.shared.formatDay(props.day)}, ${props.shared.noEventsLabel}`
    : props.shared.formatDay(props.day),
);
const activate = () => props.shared.onSlotActivate?.(props.day);
</script>

<template>
  <BlockHost
    :tag="shared.onSlotActivate ? 'button' : 'span'"
    :type="shared.onSlotActivate ? 'button' : undefined"
    class="block-event-calendar__day"
    :aria-current="isToday ? 'date' : undefined"
    :onClick="shared.onSlotActivate ? activate : undefined"
    ><span class="block-event-calendar__day-name">{{ said }}</span
    ><span class="block-event-calendar__day-number" aria-hidden="true">{{
      shared.formatDayNumber(day)
    }}</span></BlockHost
  >
</template>
