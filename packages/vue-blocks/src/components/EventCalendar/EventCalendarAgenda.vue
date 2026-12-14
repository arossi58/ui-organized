<!-- The agenda: the days of the range that have events, each under its date. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  calendarAgendaDays,
  calendarDatePart,
  calendarEventTime,
  type BlockHeadingLevel,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import EventCalendarEvent from "./EventCalendarEvent.js";
import type { EventCalendarEvent as EventData } from "../../types.js";
import type { CalendarShared } from "./shared.js";

const props = defineProps<{
  shared: CalendarShared;
  events: EventData[];
  range: { start: string; end: string };
  level: BlockHeadingLevel;
}>();

const days = computed(() => calendarAgendaDays(props.events, props.range));
const todayDate = computed(() =>
  props.shared.today != null ? calendarDatePart(props.shared.today) : undefined,
);
</script>

<template>
  <template v-if="days.length === 0">
    <p
      v-if="shared.noEventsLabel != null"
      class="block-event-calendar__agenda-empty text-default-body-medium"
    >
      {{ shared.noEventsLabel }}
    </p>
  </template>
  <ol v-else class="block-event-calendar__agenda">
    <li
      v-for="{ date, events: entries } in days"
      :key="date"
      class="block-event-calendar__agenda-day"
      :data-today="date === todayDate ? '' : undefined"
    >
      <BlockHost
        :tag="`h${level}`"
        class="block-event-calendar__agenda-date text-strong-body-medium"
        :aria-current="date === todayDate ? 'date' : undefined"
        >{{ shared.formatDay(date) }}</BlockHost
      >
      <ul class="block-event-calendar__events">
        <li v-for="entry in entries" :key="entry.event.id" class="block-event-calendar__item">
          <EventCalendarEvent
            :entry="entry"
            :shared="shared"
            :time="
              entry.allDay
                ? shared.allDayLabel
                : calendarEventTime(entry, shared.formatTime, 'range')
            "
            description
          />
        </li>
      </ul>
    </li>
  </ol>
</template>
