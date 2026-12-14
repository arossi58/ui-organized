/**
 * EventCalendar: a calendar of events in a month grid, a week or a day of
 * hours, or an agenda list.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/event-calendar.css`.
 *
 * Every date here is an ISO string (`YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` for a
 * time), read by hand into its parts and counted in whole days from
 * 1970-01-01. No `Date` is ever made, so no reader's time zone or daylight
 * saving can move an event to another day. The block formats nothing: every
 * date and time a reader sees comes from a formatter the caller passes.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCalendarEventData, BlockCalendarRange, BlockCalendarView } from "./collab.js";

/** The first day of a week: 0 is Sunday, 1 Monday, and so on to 6, Saturday. */
export type BlockCalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Every view, in the order the view switch offers them. */
export const EVENT_CALENDAR_VIEWS: readonly BlockCalendarView[] = [
  "month",
  "week",
  "day",
  "agenda",
];

/** The block's English defaults for its screen-reader words and its numbers. */
export const EVENT_CALENDAR_DEFAULTS = {
  /** The view switch's accessible name. */
  viewLabel: "View",
  /** An event's accessible name. `{title}`, `{start}` and `{end}` are filled in. */
  eventLabel: "{title}, {start} to {end}",
  /** The "+n more" button in a month cell. `{count}` is how many are hidden. */
  moreLabel: "{count} more",
  /** Said after an event's name on each day after its first. */
  continuedLabel: "Continued",
  /** Events a month cell lists before the rest fold into "{count} more". */
  maxEventsPerDay: 3,
  /** Monday. */
  weekStartsOn: 1 as BlockCalendarWeekday,
  /** The first hour the week and day views show. */
  dayStartHour: 7,
  /** The hour the week and day views end at. */
  dayEndHour: 19,
} as const;

/** The shortest an event is drawn in the week and day views, in hours, so a brief one can still be pressed. */
export const EVENT_CALENDAR_MIN_EVENT_HOURS = 0.5;

/**
 * An EventCalendar's root, named for the view it shows. Not a section band,
 * so it carries no section classes.
 */
export const blockEventCalendarStyles = cva("block-event-calendar", {
  variants: {
    view: {
      month: "block-event-calendar--month",
      week: "block-event-calendar--week",
      day: "block-event-calendar--day",
      agenda: "block-event-calendar--agenda",
    } satisfies Record<BlockCalendarView, string>,
  },
  defaultVariants: { view: "month" },
});

export type BlockEventCalendarVariants = VariantProps<typeof blockEventCalendarStyles>;

// ── Dates ───────────────────────────────────────────────────────────────────

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** The year, month (1 to 12) and day of `YYYY-MM-DD`, or of the date part of `YYYY-MM-DDTHH:mm`. */
export function calendarDateParts(value: string): { year: number; month: number; day: number } {
  const match = /^(-?\d{4,})-(\d{2})-(\d{2})/.exec(value);
  if (!match) throw new RangeError(`Not an ISO date: "${value}"`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Days from 1970-01-01 to a calendar date (proleptic Gregorian; Howard Hinnant's `days_from_civil`). */
function serial(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** The calendar date `days` after 1970-01-01 (`civil_from_days`). */
function fromSerial(days: number): string {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  return `${year < 0 ? "-" : ""}${pad(Math.abs(year), 4)}-${pad(month)}-${pad(day)}`;
}

const toSerial = (value: string) => {
  const { year, month, day } = calendarDateParts(value);
  return serial(year, month, day);
};

/** The `YYYY-MM-DD` part of a date or a date and time. */
export function calendarDatePart(value: string): string {
  const { year, month, day } = calendarDateParts(value);
  return `${year < 0 ? "-" : ""}${pad(Math.abs(year), 4)}-${pad(month)}-${pad(day)}`;
}

/** The `HH:mm` part of `YYYY-MM-DDTHH:mm`, or `undefined` for a date alone. */
export function calendarTimePart(value: string): string | undefined {
  const match = /T(\d{2}):(\d{2})/.exec(value);
  return match ? `${match[1]}:${match[2]}` : undefined;
}

/** Minutes after midnight of `HH:mm`. */
export function calendarMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) throw new RangeError(`Not a time: "${time}"`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** `HH:mm` for a number of minutes after midnight (24:00 for the end of a day). */
export function calendarTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** The date `days` after `date` (before it when negative). */
export function addDays(date: string, days: number): string {
  return fromSerial(toSerial(date) + days);
}

/** The same day `months` later, or the month's last day when it has no such day (31 January plus one month is 28 or 29 February). */
export function addMonths(date: string, months: number): string {
  const { year, month, day } = calendarDateParts(date);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = index - y * 12 + 1;
  return fromSerial(serial(y, m, Math.min(day, daysInMonth(y, m))));
}

function daysInMonth(year: number, month: number): number {
  const next = month === 12 ? serial(year + 1, 1, 1) : serial(year, month + 1, 1);
  return next - serial(year, month, 1);
}

/** -1, 0 or 1 as `a` is before, the same day as, or after `b`. Times are ignored. */
export function compareDates(a: string, b: string): -1 | 0 | 1 {
  const d = toSerial(a) - toSerial(b);
  return d < 0 ? -1 : d > 0 ? 1 : 0;
}

/** Whole days from `a` to `b`: positive when `b` is later. */
export function daysBetween(a: string, b: string): number {
  return toSerial(b) - toSerial(a);
}

/** The day of the week: 0 is Sunday, 6 Saturday. */
export function dayOfWeek(date: string): BlockCalendarWeekday {
  // 1970-01-01 was a Thursday.
  return ((((toSerial(date) + 4) % 7) + 7) % 7) as BlockCalendarWeekday;
}

/** The first day of the week `date` falls in. */
export function startOfWeek(
  date: string,
  weekStartsOn: number = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
): string {
  return addDays(date, -((dayOfWeek(date) - weekStartsOn + 7) % 7));
}

/** The seven days of the week `date` falls in, from its first. */
export function weekDays(
  date: string,
  weekStartsOn: number = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
): string[] {
  const first = startOfWeek(date, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** The first day of the month `date` falls in. */
export function startOfMonth(date: string): string {
  const { year, month } = calendarDateParts(date);
  return fromSerial(serial(year, month, 1));
}

/** The last day of the month `date` falls in. */
export function endOfMonth(date: string): string {
  return addDays(addMonths(startOfMonth(date), 1), -1);
}

/** Whether two dates are in the same month of the same year. */
export function sameMonth(a: string, b: string): boolean {
  return startOfMonth(a) === startOfMonth(b);
}

/**
 * The month `date` falls in, as whole weeks of seven days: from the first day
 * of the week holding the 1st to the last day of the week holding the last
 * day. Four to six weeks; the days outside the month are real days.
 */
export function monthGrid(
  date: string,
  weekStartsOn: number = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
): string[][] {
  const first = startOfWeek(startOfMonth(date), weekStartsOn);
  const last = endOfMonth(date);
  const weeks: string[][] = [];
  for (let start = first; compareDates(start, last) <= 0; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }
  return weeks;
}

/** The day of the month, without a leading zero: the default `formatDayNumber`. */
export function calendarDayNumber(date: string): string {
  return String(calendarDateParts(date).day);
}

// ── Views ───────────────────────────────────────────────────────────────────

/** The view shown: `view` when the switch offers it, and the first view offered otherwise. */
export function calendarView(
  view: BlockCalendarView | undefined,
  views: readonly BlockCalendarView[] = EVENT_CALENDAR_VIEWS,
): BlockCalendarView {
  const offered = views.length > 0 ? views : EVENT_CALENDAR_VIEWS;
  return view != null && offered.includes(view) ? view : offered[0]!;
}

/**
 * The days a view shows, inclusive: the month grid's weeks (days outside the
 * month included), the week, the day, or the month for the agenda.
 */
export function calendarRange(
  view: BlockCalendarView,
  date: string,
  weekStartsOn: number = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
): BlockCalendarRange {
  const anchor = calendarDatePart(date);
  switch (view) {
    case "month": {
      const weeks = monthGrid(anchor, weekStartsOn);
      return { start: weeks[0]![0]!, end: weeks[weeks.length - 1]![6]!, view, date: anchor };
    }
    case "week": {
      const days = weekDays(anchor, weekStartsOn);
      return { start: days[0]!, end: days[6]!, view, date: anchor };
    }
    case "day":
      return { start: anchor, end: anchor, view, date: anchor };
    case "agenda":
      return { start: startOfMonth(anchor), end: endOfMonth(anchor), view, date: anchor };
  }
}

/** The date a Previous (`-1`) or Next (`1`) press moves to: a month, a week or a day, as the view shows. */
export function shiftCalendarDate(view: BlockCalendarView, date: string, step: number): string {
  if (view === "week") return addDays(date, 7 * step);
  if (view === "day") return addDays(date, step);
  return addMonths(date, step);
}

/** The days a week or day view lays out as columns. */
export function calendarColumns(
  view: "week" | "day",
  date: string,
  weekStartsOn: number = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
): string[] {
  return view === "day" ? [calendarDatePart(date)] : weekDays(date, weekStartsOn);
}

/** The hours a week or day view labels, as `HH:mm`: from `startHour` up to, not including, `endHour`. */
export function calendarHours(
  startHour: number = EVENT_CALENDAR_DEFAULTS.dayStartHour,
  endHour: number = EVENT_CALENDAR_DEFAULTS.dayEndHour,
): string[] {
  const [start, end] = hourWindow(startHour, endHour);
  return Array.from({ length: end - start }, (_, i) => calendarTime((start + i) * 60));
}

/** A whole-hour window inside one day, at least an hour long. */
function hourWindow(startHour: number, endHour: number): [number, number] {
  const start = Math.min(Math.max(Math.floor(startHour), 0), 23);
  const end = Math.min(Math.max(Math.ceil(endHour), start + 1), 24);
  return [start, end];
}

/**
 * Where the now line sits, in hours from `startHour`, or `undefined` when
 * `now` (`HH:mm`) is outside the hours shown.
 */
export function calendarNowOffset(
  now: string,
  startHour: number = EVENT_CALENDAR_DEFAULTS.dayStartHour,
  endHour: number = EVENT_CALENDAR_DEFAULTS.dayEndHour,
): number | undefined {
  const [start, end] = hourWindow(startHour, endHour);
  const at = calendarMinutes(now) / 60;
  return at < start || at > end ? undefined : at - start;
}

// ── Events ──────────────────────────────────────────────────────────────────

/** One event as it falls on one day. */
export interface CalendarDayEvent<E extends BlockCalendarEventData = BlockCalendarEventData> {
  event: E;
  /** Whether it is drawn as all-day: it says so, or it has no time. */
  allDay: boolean;
  /** It began on an earlier day. */
  continuesBefore: boolean;
  /** It goes on to a later day. */
  continuesAfter: boolean;
}

/** Whether an event is all-day: it says so, or its start has no time. */
export function isAllDayEvent(event: Pick<BlockCalendarEventData, "allDay" | "start">): boolean {
  return event.allDay === true || calendarTimePart(event.start) === undefined;
}

/**
 * The first and last day an event is on. A timed event that ends at midnight
 * ends on the day before; one whose end is before its start is on its start
 * day alone.
 */
export function calendarEventDays(
  event: Pick<BlockCalendarEventData, "allDay" | "start" | "end">,
): {
  first: string;
  last: string;
} {
  const first = calendarDatePart(event.start);
  let last = calendarDatePart(event.end);
  if (
    !isAllDayEvent(event) &&
    calendarTimePart(event.end) === "00:00" &&
    compareDates(last, first) > 0
  ) {
    last = addDays(last, -1);
  }
  return { first, last: compareDates(last, first) < 0 ? first : last };
}

/** Minutes after midnight an event starts and ends on `date`, past the day's edges when it continues. */
function minutesOn(event: BlockCalendarEventData, date: string): [number, number] {
  const { first, last } = calendarEventDays(event);
  const start = date === first ? calendarMinutes(calendarTimePart(event.start) ?? "00:00") : 0;
  const endTime = calendarTimePart(event.end);
  let end = date === last ? (endTime === undefined ? 1440 : calendarMinutes(endTime)) : 1440;
  // Ends at midnight the next day, or the same minute it starts.
  if (date === last && calendarDatePart(event.end) !== last) end = 1440;
  if (end < start) end = start;
  return [start, end];
}

/**
 * The events on `date`, in the order a day lists them: all-day ones first,
 * then by start, a longer one before a shorter one that starts with it, and
 * the caller's order after that. Each says whether it began on an earlier day
 * or goes on to a later one.
 */
export function eventsOnDay<E extends BlockCalendarEventData>(
  events: readonly E[],
  date: string,
): CalendarDayEvent<E>[] {
  const day = calendarDatePart(date);
  const on = events
    .map((event, index) => ({ event, index, ...calendarEventDays(event) }))
    .filter(({ first, last }) => compareDates(first, day) <= 0 && compareDates(day, last) <= 0)
    .map(({ event, index, first, last }) => {
      const allDay = isAllDayEvent(event);
      const [start, end] = allDay ? [0, 1440] : minutesOn(event, day);
      return {
        entry: { event, allDay, continuesBefore: first !== day, continuesAfter: last !== day },
        index,
        start,
        end,
      };
    });
  on.sort(
    (a, b) =>
      Number(b.entry.allDay) - Number(a.entry.allDay) ||
      a.start - b.start ||
      b.end - a.end ||
      a.index - b.index,
  );
  return on.map(({ entry }) => entry);
}

/** One timed event placed in a day column of the week or day view. */
export interface CalendarEventPlacement<
  E extends BlockCalendarEventData = BlockCalendarEventData,
> extends CalendarDayEvent<E> {
  /** Its top, in hours from the first hour shown (`--event-start`). */
  start: number;
  /** Its bottom, in hours from the first hour shown (`--event-end`). */
  end: number;
  /** Which of its cluster's lanes it is in, from 0 (`--event-lane`). */
  lane: number;
  /** How many lanes its cluster of overlapping events needs (`--event-lanes`). */
  lanes: number;
  /** It starts outside the hours shown, so its top is not its real start. */
  clippedStart: boolean;
  /** It ends outside the hours shown, so its bottom is not its real end. */
  clippedEnd: boolean;
}

/**
 * The timed events on `date`, placed in the hours from `startHour` to
 * `endHour`, in time order (the order the DOM lists them).
 *
 * An event outside those hours is clipped to the edge it is beyond, and drawn
 * at least `EVENT_CALENDAR_MIN_EVENT_HOURS` tall so it can still be pressed.
 * Overlapping events share a cluster and each takes the first lane free when
 * it starts; every event in a cluster knows how many lanes the cluster has.
 */
export function layoutDay<E extends BlockCalendarEventData>(
  events: readonly E[],
  date: string,
  startHour: number = EVENT_CALENDAR_DEFAULTS.dayStartHour,
  endHour: number = EVENT_CALENDAR_DEFAULTS.dayEndHour,
): CalendarEventPlacement<E>[] {
  const [first, last] = hourWindow(startHour, endHour);
  const top = first * 60;
  const bottom = last * 60;
  const min = EVENT_CALENDAR_MIN_EVENT_HOURS * 60;
  const day = calendarDatePart(date);

  const placed = eventsOnDay(events, day)
    .filter((entry) => !entry.allDay)
    .map((entry) => {
      const [realStart, realEnd] = minutesOn(entry.event, day);
      let start = Math.min(Math.max(realStart, top), bottom);
      let end = Math.min(Math.max(realEnd, top), bottom);
      if (end - start < min) {
        if (start + min <= bottom) end = start + min;
        else {
          start = bottom - min;
          end = bottom;
        }
      }
      const outside = (minute: number) => minute < top || minute > bottom;
      return { entry, start, end, clippedStart: outside(realStart), clippedEnd: outside(realEnd) };
    });

  const out: CalendarEventPlacement<E>[] = [];
  let cluster: { at: number; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const { at, lane } of cluster) out[at] = { ...out[at]!, lane, lanes: laneEnds.length };
    cluster = [];
    laneEnds = [];
    clusterEnd = -1;
  };
  placed.forEach(({ entry, start, end, clippedStart, clippedEnd }, at) => {
    if (cluster.length > 0 && start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    out[at] = {
      ...entry,
      start: (start - top) / 60,
      end: (end - top) / 60,
      lane,
      lanes: 1,
      clippedStart,
      clippedEnd,
    };
    cluster.push({ at, lane });
    clusterEnd = Math.max(clusterEnd, end);
  });
  flush();
  return out;
}

/** The events a month cell lists, and how many fold into "{count} more". */
export function monthCellEvents<E extends BlockCalendarEventData>(
  events: readonly E[],
  date: string,
  max: number = EVENT_CALENDAR_DEFAULTS.maxEventsPerDay,
): { shown: CalendarDayEvent<E>[]; more: number } {
  const all = eventsOnDay(events, date);
  const limit = Math.max(0, Math.floor(max));
  return { shown: all.slice(0, limit), more: Math.max(0, all.length - limit) };
}

/** The days from `range.start` to `range.end` that have events, each with its events in order: the agenda. */
export function calendarAgendaDays<E extends BlockCalendarEventData>(
  events: readonly E[],
  range: Pick<BlockCalendarRange, "start" | "end">,
): { date: string; events: CalendarDayEvent<E>[] }[] {
  const days: { date: string; events: CalendarDayEvent<E>[] }[] = [];
  const count = daysBetween(range.start, range.end);
  for (let i = 0; i <= count; i++) {
    const date = addDays(range.start, i);
    const on = eventsOnDay(events, date);
    if (on.length > 0) days.push({ date, events: on });
  }
  return days;
}

/** The all-day events on any of `days`: whether a week or day view needs its all-day row. */
export function hasAllDayEvents(
  events: readonly BlockCalendarEventData[],
  days: readonly string[],
): boolean {
  return days.some((day) => eventsOnDay(events, day).some((entry) => entry.allDay));
}

// ── Words ───────────────────────────────────────────────────────────────────

/** An event's name from a template: every `{title}`, `{start}` and `{end}` replaced. */
export function formatEventLabel(
  template: string,
  values: { title: string; start: string; end: string },
): string {
  return template
    .split("{title}")
    .join(values.title)
    .split("{start}")
    .join(values.start)
    .split("{end}")
    .join(values.end);
}

/** "{count} more", filled in. */
export function formatCalendarMore(template: string, count: number): string {
  return template.split("{count}").join(String(count));
}

/** What an EventCalendar needs to name an event in words. */
export interface CalendarEventNameOptions {
  eventLabel?: string;
  allDayLabel?: string;
  continuedLabel?: string;
  formatTime: (time: string) => string;
  formatDay: (date: string) => string;
}

/**
 * An event's accessible name, as every view gives it:
 *
 * - timed, on one day: `eventLabel` with its start and end times;
 * - timed, over several days: the same, each time after its day;
 * - all-day, on one day: the title and `allDayLabel`;
 * - all-day, over several days: `eventLabel` with its first and last days,
 *   then `allDayLabel`.
 *
 * Shown on a day after its first, `continuedLabel` follows.
 */
export function calendarEventName(
  entry: Pick<CalendarDayEvent, "event" | "allDay" | "continuesBefore">,
  options: CalendarEventNameOptions,
): string {
  const { event, allDay, continuesBefore } = entry;
  const template = options.eventLabel ?? EVENT_CALENDAR_DEFAULTS.eventLabel;
  const { first, last } = calendarEventDays(event);
  const allDayWords = options.allDayLabel ? `, ${options.allDayLabel}` : "";
  let name: string;
  if (allDay) {
    name =
      first === last
        ? `${event.title}${allDayWords}`
        : `${formatEventLabel(template, {
            title: event.title,
            start: options.formatDay(first),
            end: options.formatDay(last),
          })}${allDayWords}`;
  } else {
    const startTime = options.formatTime(calendarTimePart(event.start) ?? "00:00");
    const endTime = options.formatTime(calendarTimePart(event.end) ?? "00:00");
    name =
      first === last
        ? formatEventLabel(template, { title: event.title, start: startTime, end: endTime })
        : formatEventLabel(template, {
            title: event.title,
            start: `${options.formatDay(first)}, ${startTime}`,
            end: `${options.formatDay(calendarDatePart(event.end))}, ${endTime}`,
          });
  }
  if (continuesBefore) {
    name += `, ${options.continuedLabel ?? EVENT_CALENDAR_DEFAULTS.continuedLabel}`;
  }
  return name;
}

/** The time an event shows beside its title: its start (`short`), or its start and end (`range`). Nothing for an all-day event. */
export function calendarEventTime(
  entry: Pick<CalendarDayEvent, "event" | "allDay">,
  formatTime: (time: string) => string,
  style: "short" | "range",
): string | undefined {
  if (entry.allDay) return undefined;
  const start = formatTime(calendarTimePart(entry.event.start) ?? "00:00");
  if (style === "short") return start;
  return `${start} – ${formatTime(calendarTimePart(entry.event.end) ?? "00:00")}`;
}

/** An hour slot's value, as `onSlotActivate` reports it: `YYYY-MM-DDTHH:mm`. */
export function calendarSlot(date: string, time: string): string {
  return `${calendarDatePart(date)}T${time}`;
}
