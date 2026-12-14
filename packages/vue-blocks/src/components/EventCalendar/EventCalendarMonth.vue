<!-- The month: a table of weeks, each day's events and its "more". -->
<script setup lang="ts">
import { computed } from "vue";
import {
  calendarDatePart,
  calendarEventTime,
  formatCalendarMore,
  monthCellEvents,
  monthGrid,
  sameMonth,
} from "@ui-organized/blocks-core";
import EventCalendarDay from "./EventCalendarDay.vue";
import EventCalendarEvent from "./EventCalendarEvent.js";
import type { EventCalendarEvent as EventData } from "../../types.js";
import type { CalendarShared } from "./shared.js";

const props = defineProps<{
  shared: CalendarShared;
  date: string;
  caption: string;
  weekStartsOn: number;
  events: EventData[];
  max: number;
  moreLabel: string;
}>();
const emit = defineEmits<{ more: [day: string] }>();

const weeks = computed(() => monthGrid(props.date, props.weekStartsOn));
// Each day with the events its cell shows and how many more it has.
const rows = computed(() =>
  weeks.value.map((week) =>
    week.map((day) => ({ day, ...monthCellEvents(props.events, day, props.max) })),
  ),
);
const isToday = (day: string) =>
  props.shared.today != null && calendarDatePart(props.shared.today) === day;
</script>

<template>
  <table class="block-event-calendar__month">
    <caption class="block-event-calendar__caption">
      {{
        caption
      }}
    </caption>
    <thead>
      <tr>
        <th v-for="day in weeks[0]" :key="day" scope="col" class="block-event-calendar__weekday">
          <span class="block-event-calendar__weekday-short" aria-hidden="true">{{
            shared.formatWeekday(day, "short")
          }}</span
          ><span class="block-event-calendar__weekday-long">{{
            shared.formatWeekday(day, "long")
          }}</span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="week in rows" :key="week[0]!.day">
        <td
          v-for="{ day, ...cell } in week"
          :key="day"
          class="block-event-calendar__cell"
          :data-outside="sameMonth(day, date) ? undefined : ''"
          :data-today="isToday(day) ? '' : undefined"
        >
          <EventCalendarDay :day="day" :shared="shared" :empty="cell.shown.length === 0" />
          <ul v-if="cell.shown.length > 0" class="block-event-calendar__events">
            <li
              v-for="entry in cell.shown"
              :key="entry.event.id"
              class="block-event-calendar__item"
            >
              <EventCalendarEvent
                :entry="entry"
                :shared="shared"
                :time="calendarEventTime(entry, shared.formatTime, 'short')"
              />
            </li>
          </ul>
          <button
            v-if="cell.more > 0"
            type="button"
            class="block-event-calendar__more"
            @click="emit('more', day)"
          >
            {{ formatCalendarMore(moreLabel, cell.more)
            }}<span class="block-event-calendar__more-day">{{ `, ${shared.formatDay(day)}` }}</span>
          </button>
        </td>
      </tr>
    </tbody>
  </table>
</template>
