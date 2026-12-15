/**
 * The cases EventCalendar is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package. `propsOf` comes from
 * `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title` is a text prop in the ports. `as` stands
 * for React's `render`, as in `blockLayout.ts`.
 *
 * ── Formatters ──────────────────────────────────────────────────────────────
 *
 * The calendar formats nothing itself, and a function can't travel in a
 * case's JSON. So every fixture passes the four functions exported below,
 * `EVENT_CALENDAR_FORMATS`, written out here in plain code with no `Date`, so
 * all four frameworks print the same words. `formatDayNumber` is left to the
 * block's default.
 *
 * ── Callbacks ───────────────────────────────────────────────────────────────
 *
 * Whether an event or an hour is a button depends on a callback being given.
 * A case says so with `activatable` (`onEventActivate`) and `slotsActivatable`
 * (`onSlotActivate`), and the fixture passes a function that does nothing;
 * `onRangeChange`, `onViewChange`, `onDateChange` and `onMoreActivate` are
 * never passed, so a day's more takes its default: the day view, focus on the
 * range heading.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s: a case's `props.slots` maps slot
 * name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. EventCalendar has two: `actions`, and `event`, which stands
 * for `eventContent` (a scoped slot or template in the ports) and is drawn the
 * same for every event when present.
 */
import type {
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockCalendarView,
  BlockCalendarWeekday,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `event`. */
export type EventCalendarCaseProps = {
  title: string;
  headingLevel?: HeadingLevel;
  events: BlockCalendarEventData[];
  view?: BlockCalendarView;
  defaultView?: BlockCalendarView;
  views?: BlockCalendarView[];
  viewLabels: Record<BlockCalendarView, string>;
  viewLabel?: string;
  date?: string;
  defaultDate?: string;
  today?: string;
  now?: string;
  previousLabel: string;
  nextLabel: string;
  todayLabel?: string;
  weekStartsOn?: BlockCalendarWeekday;
  dayStartHour?: number;
  dayEndHour?: number;
  maxEventsPerDay?: number;
  moreLabel?: string;
  eventLabel?: string;
  allDayLabel?: string;
  noEventsLabel?: string;
  continuedLabel?: string;
  /** Passes an `onEventActivate` that does nothing: events become buttons. */
  activatable?: boolean;
  /** Passes an `onSlotActivate` that does nothing: hours become buttons. */
  slotsActivatable?: boolean;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

// ── The formatters every fixture passes ─────────────────────────────────────

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parts(date: string) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number) as [number, number, number];
  return { year, month, day };
}

/** 0 for Sunday (Sakamoto's method): no `Date`, so no time zone. */
function weekdayOf(date: string): number {
  const { year, month, day } = parts(date);
  const y = month < 3 ? year - 1 : year;
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4][month - 1]!;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t + day) % 7;
}

export function parityFormatDay(date: string): string {
  const { month, day } = parts(date);
  return `${WEEKDAYS[weekdayOf(date)]} ${day} ${MONTHS[month - 1]}`;
}

export function parityFormatTitle(range: BlockCalendarRange): string {
  const { year, month } = parts(range.date);
  if (range.view === "day") return `${parityFormatDay(range.date)} ${year}`;
  if (range.view === "week") {
    const a = parts(range.start);
    const b = parts(range.end);
    return `${a.day} ${MONTHS[a.month - 1]} to ${b.day} ${MONTHS[b.month - 1]} ${b.year}`;
  }
  return `${MONTHS[month - 1]} ${year}`;
}

export function parityFormatWeekday(date: string, style: "short" | "long"): string {
  const name = WEEKDAYS[weekdayOf(date)]!;
  return style === "short" ? name.slice(0, 3) : name;
}

export function parityFormatTime(time: string): string {
  const [h, m] = time.split(":").map(Number) as [number, number];
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 || h === 24 ? "am" : "pm"}`;
}

/** Spread into the block by every fixture. */
export const EVENT_CALENDAR_FORMATS = {
  formatTitle: parityFormatTitle,
  formatDay: parityFormatDay,
  formatWeekday: parityFormatWeekday,
  formatTime: parityFormatTime,
};

// ── Cases ───────────────────────────────────────────────────────────────────

const EVENTS: BlockCalendarEventData[] = [
  {
    id: "plan",
    title: "Planning",
    start: "2026-11-30T09:30",
    end: "2026-11-30T11:00",
    color: 1,
    description: "Room 4",
  },
  { id: "launch", title: "Launch", start: "2026-12-01", end: "2026-12-01", allDay: true, color: 2 },
  { id: "standup", title: "Standup", start: "2026-12-02T09:00", end: "2026-12-02T09:15", color: 1 },
  { id: "review", title: "Review", start: "2026-12-02T09:30", end: "2026-12-02T11:00", color: 3 },
  { id: "pair", title: "Pairing", start: "2026-12-02T10:00", end: "2026-12-02T11:30", color: 4 },
  { id: "lunch", title: "Lunch", start: "2026-12-02T12:30", end: "2026-12-02T13:30", color: 5 },
  {
    id: "offsite",
    title: "Offsite",
    start: "2026-12-03",
    end: "2026-12-04",
    allDay: true,
    color: 7,
  },
  {
    id: "early",
    title: "Early call",
    start: "2026-12-03T06:30",
    end: "2026-12-03T07:30",
    color: 8,
  },
  {
    id: "late",
    title: "Late deploy",
    start: "2026-12-16T22:00",
    end: "2026-12-17T01:00",
    color: 6,
  },
  { id: "plain", title: "No colour", start: "2026-12-10T13:00", end: "2026-12-10T14:00" },
];

const BASE: EventCalendarCaseProps = {
  title: "Calendar",
  events: EVENTS,
  defaultDate: "2026-12-02",
  viewLabels: { month: "Month", week: "Week", day: "Day", agenda: "Agenda" },
  previousLabel: "Previous",
  nextLabel: "Next",
};

const TODAY = { today: "2026-12-02", todayLabel: "Today", now: "10:30" };

export const EVENT_CALENDAR_CASES: BlockCase<EventCalendarCaseProps>[] = [
  // A <section> named by its h2: the header, the toolbar and a month table.
  { name: "default", props: BASE },
  // Today marked, its button shown, and the now line (in the hour views).
  { name: "today", props: { ...BASE, ...TODAY } },
  { name: "activatable", props: { ...BASE, activatable: true } },
  { name: "weekStartsOn/0", props: { ...BASE, weekStartsOn: 0 } },
  // A month of six weeks, and one of four (February 2026 starts on a Monday).
  { name: "month, six weeks", props: { ...BASE, defaultDate: "2026-08-15" } },
  { name: "month, four weeks", props: { ...BASE, defaultDate: "2026-02-10", events: [] } },
  // A busy day folds into a "more" button naming the day.
  { name: "maxEventsPerDay/1", props: { ...BASE, maxEventsPerDay: 1, activatable: true } },
  {
    name: "labels",
    props: {
      ...BASE,
      maxEventsPerDay: 2,
      moreLabel: "+{count}",
      eventLabel: "{title} ({start}-{end})",
      allDayLabel: "Whole day",
      continuedLabel: "Carries on",
      noEventsLabel: "Free",
      viewLabel: "Show as",
    },
  },
  { name: "view/week", props: { ...BASE, ...TODAY, defaultView: "week" } },
  {
    name: "view/week, activatable",
    props: { ...BASE, defaultView: "week", activatable: true, slotsActivatable: true },
  },
  // Hours 8 to 12: the early call is clipped at the top, the lunch at the bottom.
  {
    name: "view/week, hours",
    props: { ...BASE, defaultView: "week", dayStartHour: 8, dayEndHour: 12 },
  },
  // A week with no all-day event has no all-day row.
  {
    name: "view/week, no all-day",
    props: { ...BASE, defaultView: "week", defaultDate: "2026-12-16" },
  },
  { name: "view/day", props: { ...BASE, ...TODAY, defaultView: "day", slotsActivatable: true } },
  {
    name: "view/day, empty",
    props: { ...BASE, defaultView: "day", defaultDate: "2026-12-05", noEventsLabel: "No events" },
  },
  {
    name: "view/agenda",
    props: { ...BASE, ...TODAY, defaultView: "agenda", allDayLabel: "All day" },
  },
  {
    name: "view/agenda, empty",
    props: { ...BASE, defaultView: "agenda", events: [], noEventsLabel: "Nothing this month" },
  },
  // Empty, with nothing to say: no body at all.
  { name: "view/agenda, empty, no label", props: { ...BASE, defaultView: "agenda", events: [] } },
  // Controlled: the view and the date the case holds.
  {
    name: "controlled",
    props: { ...BASE, defaultDate: undefined, date: "2026-12-16", view: "week" },
  },
  // One view is no switch.
  { name: "views/one", props: { ...BASE, views: ["agenda"], defaultView: "agenda" } },
  { name: "views/two", props: { ...BASE, views: ["month", "agenda"] } },
  // A default view not offered shows the first that is.
  {
    name: "views, default not offered",
    props: { ...BASE, views: ["week", "day"], defaultView: "month" },
  },
  { name: "headingLevel/3", props: { ...BASE, headingLevel: 3 } },
  { name: "actions", props: { ...BASE, slots: { actions: "New event" } } },
  { name: "event slot", props: { ...BASE, defaultView: "agenda", slots: { event: "Extra" } } },
  { name: "as/div", props: { ...BASE, as: "div" } },
  // Named by aria-label: the title no longer names the section.
  { name: "aria-label", props: { ...BASE, "aria-label": "Team calendar" } },
];
