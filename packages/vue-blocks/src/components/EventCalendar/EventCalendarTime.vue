<!-- A week or a day: the hours down the side, each day a column of placed events. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  calendarDatePart,
  calendarEventTime,
  calendarHours,
  calendarNowOffset,
  calendarSlot,
  eventsOnDay,
  hasAllDayEvents,
  layoutDay,
} from "@ui-organized/blocks-core";
import EventCalendarEvent from "./EventCalendarEvent.js";
import type { EventCalendarEvent as EventData } from "../../types.js";
import type { CalendarShared } from "./shared.js";

const props = defineProps<{
  shared: CalendarShared;
  days: string[];
  events: EventData[];
  startHour: number;
  endHour: number;
  now?: string;
}>();

const hours = computed(() => calendarHours(props.startHour, props.endHour));
const allDay = computed(() => hasAllDayEvents(props.events, props.days));
const nowAt = computed(() =>
  props.now != null ? calendarNowOffset(props.now, props.startHour, props.endHour) : undefined,
);
const todayDate = computed(() =>
  props.shared.today != null ? calendarDatePart(props.shared.today) : undefined,
);
const gridStyle = computed(() => ({
  "--block-calendar-days": props.days.length,
  "--block-calendar-hours": hours.value.length,
}));
const columns = computed(() =>
  props.days.map((day) => ({
    day,
    allDay: eventsOnDay(props.events, day).filter((entry) => entry.allDay),
    placed: layoutDay(props.events, day, props.startHour, props.endHour),
  })),
);
</script>

<template>
  <div class="block-event-calendar__scroller">
    <div class="block-event-calendar__grid" :style="gridStyle">
      <div class="block-event-calendar__columns-head" aria-hidden="true">
        <span class="block-event-calendar__corner" />
        <span
          v-for="day in days"
          :key="day"
          class="block-event-calendar__column-head"
          :data-today="day === todayDate ? '' : undefined"
          ><span class="block-event-calendar__column-weekday">{{
            shared.formatWeekday(day, "short")
          }}</span
          ><span class="block-event-calendar__column-number">{{
            shared.formatDayNumber(day)
          }}</span></span
        >
      </div>
      <div v-if="allDay" class="block-event-calendar__all-day">
        <span class="block-event-calendar__all-day-label" aria-hidden="true">{{
          shared.allDayLabel
        }}</span>
        <div
          v-for="{ day, allDay: entries } in columns"
          :key="day"
          class="block-event-calendar__all-day-day"
        >
          <ul
            v-if="entries.length > 0"
            class="block-event-calendar__events"
            :aria-label="shared.formatDay(day)"
          >
            <li v-for="entry in entries" :key="entry.event.id" class="block-event-calendar__item">
              <EventCalendarEvent :entry="entry" :shared="shared" />
            </li>
          </ul>
        </div>
      </div>
      <div class="block-event-calendar__hours-body">
        <div class="block-event-calendar__hours" aria-hidden="true">
          <span
            v-for="(hour, index) in hours"
            :key="hour"
            class="block-event-calendar__hour"
            :style="{ '--block-calendar-hour-index': index }"
            >{{ shared.formatTime(hour) }}</span
          >
        </div>
        <div
          v-for="{ day, placed } in columns"
          :key="day"
          role="group"
          :aria-label="shared.formatDay(day)"
          :aria-current="day === todayDate ? 'date' : undefined"
          class="block-event-calendar__day-column"
          :data-today="day === todayDate ? '' : undefined"
        >
          <div v-if="shared.onSlotActivate != null" class="block-event-calendar__slots">
            <button
              v-for="hour in hours"
              :key="hour"
              type="button"
              class="block-event-calendar__slot"
              :aria-label="`${shared.formatDay(day)}, ${shared.formatTime(hour)}`"
              @click="shared.onSlotActivate!(calendarSlot(day, hour))"
            />
          </div>
          <ol v-if="placed.length > 0" class="block-event-calendar__timed">
            <li
              v-for="place in placed"
              :key="place.event.id"
              class="block-event-calendar__timed-item"
              :data-clipped-start="place.clippedStart ? '' : undefined"
              :data-clipped-end="place.clippedEnd ? '' : undefined"
              :style="{
                '--event-start': place.start,
                '--event-end': place.end,
                '--event-lane': place.lane,
                '--event-lanes': place.lanes,
              }"
            >
              <EventCalendarEvent
                :entry="place"
                :shared="shared"
                :time="calendarEventTime(place, shared.formatTime, 'range')"
                description
              />
            </li>
          </ol>
          <p v-else-if="shared.noEventsLabel != null" class="block-event-calendar__none">
            {{ shared.noEventsLabel }}
          </p>
          <span
            v-if="day === todayDate && nowAt !== undefined"
            class="block-event-calendar__now"
            aria-hidden="true"
            :style="{ '--block-calendar-now': nowAt }"
          />
        </div>
      </div>
    </div>
  </div>
</template>
