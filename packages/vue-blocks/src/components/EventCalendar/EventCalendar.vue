<!--
  A calendar of events: a month grid, a week or a day of hours, or an agenda
  of the days that have events. Slots: `actions` (at the toolbar's end) and
  the scoped `event-content`, given `{ event }`, drawn inside each event's
  decorative body.

  It holds no events and reads no clock. The page passes the events, today's
  date and the time now, and formats every date and time the reader sees; the
  calendar places them. Moving between months, weeks and days, or switching
  the view, is reported (`dateChange`, `viewChange`, `rangeChange`, and the
  `update:` pair of each for `v-model:date` and `v-model:view`) so the page
  can load what the new range needs; `rangeChange` also fires once on mount.
  An `eventActivate` listener makes each event a button, a `slotActivate` one
  each day number (and each hour of a week or day), and a `moreActivate` one
  takes a month day's "more" from the calendar, which otherwise opens that day.

  Every event and every day button is in the tab order, row by row in the
  month grid. There is no arrow-key grid navigation. React's EventCalendar
  renders the same markup.
-->
<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, useId, watch } from "vue";
import { Button, SegmentedControl, internalGlyph as glyph } from "@ui-organized/vue";
import {
  EVENT_CALENDAR_DEFAULTS,
  EVENT_CALENDAR_LABELS,
  EVENT_CALENDAR_VIEWS,
  blockEventCalendarStyles,
  blockHeadingLevelBelow,
  calendarColumns,
  calendarDatePart,
  calendarDayNumber,
  calendarRange,
  calendarView,
  shiftCalendarDate,
} from "@ui-organized/blocks-core";
import { useAnnouncement } from "../../internal/announce.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import EventCalendarAgenda from "./EventCalendarAgenda.vue";
import EventCalendarMonth from "./EventCalendarMonth.vue";
import EventCalendarTime from "./EventCalendarTime.vue";
import type { CalendarShared } from "./shared.js";
import type {
  EventCalendarEvent,
  EventCalendarProps,
  EventCalendarRange,
  EventCalendarView,
} from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<EventCalendarProps>(), {
  headingLevel: 2,
  view: undefined,
  defaultView: "month",
  views: () => [...EVENT_CALENDAR_VIEWS],
  viewLabel: EVENT_CALENDAR_LABELS.view,
  date: undefined,
  formatDayNumber: calendarDayNumber,
  weekStartsOn: EVENT_CALENDAR_DEFAULTS.weekStartsOn,
  dayStartHour: EVENT_CALENDAR_DEFAULTS.dayStartHour,
  dayEndHour: EVENT_CALENDAR_DEFAULTS.dayEndHour,
  maxEventsPerDay: EVENT_CALENDAR_DEFAULTS.maxEventsPerDay,
  moreLabel: EVENT_CALENDAR_LABELS.more,
  eventLabel: EVENT_CALENDAR_LABELS.event,
  continuedLabel: EVENT_CALENDAR_LABELS.continued,
  as: "section",
});
const emit = defineEmits<{
  "update:view": [view: EventCalendarView];
  viewChange: [view: EventCalendarView];
  "update:date": [date: string];
  dateChange: [date: string];
  rangeChange: [range: EventCalendarRange];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "event-content"?: (scope: { event: EventCalendarEvent }) => unknown;
  }>
>();
useBlockSlots(["actions", "event-content"]);
const attrs = useAttrs();
const titleId = useId();

// The views the switch offers: all four when given none, as `calendarView` reads it.
const offered = computed<EventCalendarView[]>(() =>
  props.views.length > 0 ? props.views : [...EVENT_CALENDAR_VIEWS],
);
const ownView = ref<EventCalendarView>(props.defaultView);
const shown = computed(() => calendarView(props.view ?? ownView.value, props.views));
const ownDate = ref(props.defaultDate);
const anchor = computed(() => calendarDatePart(props.date ?? ownDate.value ?? ""));
const range = computed(() => calendarRange(shown.value, anchor.value, props.weekStartsOn));
const rangeTitle = computed(() => props.formatTitle(range.value));
const rangeKey = computed(
  () => `${range.value.view}|${range.value.date}|${range.value.start}|${range.value.end}`,
);

function changeView(next: EventCalendarView) {
  if (next === shown.value) return;
  if (props.view === undefined) ownView.value = next;
  emit("update:view", next);
  emit("viewChange", next);
}
function changeDate(next: string) {
  if (next === anchor.value) return;
  if (props.date === undefined) ownDate.value = next;
  emit("update:date", next);
  emit("dateChange", next);
}

// Once on mount, then after each move: the page loads the events it needs.
onMounted(() => emit("rangeChange", range.value));

// The range's title, said after a move, never on the first render.
const announcement = useAnnouncement(
  () => rangeKey.value,
  () => rangeTitle.value,
);

// A day's "more" replaces the month with that day: the button pressed is
// gone, so focus goes to the heading that names what is now shown.
const rangeHeading = ref<HTMLParagraphElement | null>(null);
let focusRange = false;
watch(
  rangeKey,
  () => {
    emit("rangeChange", range.value);
    if (!focusRange) return;
    focusRange = false;
    rangeHeading.value?.focus();
  },
  { flush: "post" },
);

function openDay(day: string) {
  if (props.onMoreActivate) {
    props.onMoreActivate(day);
    return;
  }
  const toDay = offered.value.includes("day") && shown.value !== "day";
  // Only when the range moves: a flag left set would pull focus to the
  // heading on some later, unrelated move.
  if (!toDay && day === anchor.value) return;
  focusRange = true;
  if (toDay) changeView("day");
  changeDate(day);
}

// Read at render, since the caller's slot is not reactive state.
const sharedOf = (): CalendarShared => ({
  formatDay: props.formatDay,
  formatTime: props.formatTime,
  formatWeekday: props.formatWeekday,
  formatDayNumber: props.formatDayNumber,
  eventLabel: props.eventLabel,
  allDayLabel: props.allDayLabel,
  noEventsLabel: props.noEventsLabel,
  continuedLabel: props.continuedLabel,
  today: props.today,
  onEventActivate: props.onEventActivate,
  onSlotActivate: props.onSlotActivate,
  eventContent: slots["event-content"],
});
const subLevel = computed(() => blockHeadingLevelBelow(props.headingLevel));
const viewItems = computed(() =>
  offered.value.map((value) => ({ value, label: props.viewLabels[value] })),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockEventCalendarStyles({ view: shown.value }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div class="block-event-calendar__header">
      <div class="block-event-calendar__heading">
        <BlockHost
          :id="titleId"
          :tag="`h${headingLevel}`"
          class="block-event-calendar__title text-strong-body-large"
          >{{ title }}</BlockHost
        >
        <p
          ref="rangeHeading"
          class="block-event-calendar__range text-strong-heading-small"
          tabindex="-1"
        >
          {{ rangeTitle }}
        </p>
      </div>
      <div class="block-event-calendar__toolbar">
        <div class="block-event-calendar__nav">
          <Button
            v-if="today != null && todayLabel != null"
            class="block-event-calendar__today"
            intent="secondary"
            size="sm"
            @click="changeDate(calendarDatePart(today))"
            >{{ todayLabel }}</Button
          >
          <Button
            class="block-event-calendar__previous"
            intent="ghost"
            size="sm"
            :icon="glyph('chevron-left')"
            :aria-label="previousLabel"
            @click="changeDate(shiftCalendarDate(shown, anchor, -1))"
          />
          <Button
            class="block-event-calendar__next"
            intent="ghost"
            size="sm"
            :icon="glyph('chevron-right')"
            :aria-label="nextLabel"
            @click="changeDate(shiftCalendarDate(shown, anchor, 1))"
          />
        </div>
        <div v-if="offered.length > 1" class="block-event-calendar__views">
          <SegmentedControl
            size="sm"
            :aria-label="viewLabel"
            :items="viewItems"
            :model-value="shown"
            @value-change="changeView($event as EventCalendarView)"
          />
        </div>
        <div v-if="slots.actions" class="block-event-calendar__actions">
          <slot name="actions" />
        </div>
      </div>
    </div>
    <p class="block-event-calendar__status" role="status">{{ announcement }}</p>
    <div class="block-event-calendar__body">
      <EventCalendarMonth
        v-if="shown === 'month'"
        :shared="sharedOf()"
        :date="anchor"
        :caption="rangeTitle"
        :week-starts-on="weekStartsOn"
        :events="events"
        :max="maxEventsPerDay"
        :more-label="moreLabel"
        @more="openDay"
      />
      <EventCalendarAgenda
        v-else-if="shown === 'agenda'"
        :shared="sharedOf()"
        :events="events"
        :range="range"
        :level="subLevel"
      />
      <EventCalendarTime
        v-else
        :shared="sharedOf()"
        :days="calendarColumns(shown, anchor, weekStartsOn)"
        :events="events"
        :start-hour="dayStartHour"
        :end-hour="dayEndHour"
        :now="now"
      />
    </div>
  </BlockHost>
</template>
