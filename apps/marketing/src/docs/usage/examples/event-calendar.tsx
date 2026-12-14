import { EventCalendar, type EventCalendarProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each calendar's title is
// an h3. The cards are about 340px wide, so every example is a narrow column.

const page = { padding: 16 };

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

const parts = (date: string) => {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number) as [number, number, number];
  return { year, month, day };
};

/** The day of the week, 0 for Sunday, without `Date` (Sakamoto's method). */
const weekday = (date: string) => {
  const { year, month, day } = parts(date);
  const y = month < 3 ? year - 1 : year;
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4][month - 1]!;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t + day) % 7;
};

const formatDay = (date: string) => {
  const { month, day } = parts(date);
  return `${WEEKDAYS[weekday(date)]} ${day} ${MONTHS[month - 1]}`;
};

const formatTime = (time: string) => {
  const [h, m] = time.split(":").map(Number) as [number, number];
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 || h === 24 ? "am" : "pm"}`;
};

const readable: Pick<
  EventCalendarProps,
  "formatTitle" | "formatDay" | "formatTime" | "formatWeekday"
> = {
  formatTitle: (range) => `${MONTHS[parts(range.date).month - 1]} ${parts(range.date).year}`,
  formatDay,
  formatTime,
  formatWeekday: (date, style) =>
    style === "short" ? WEEKDAYS[weekday(date)]!.slice(0, 3) : WEEKDAYS[weekday(date)]!,
};

/** What a page gets by printing its stored values: dates and times to decode. */
const raw: typeof readable = {
  formatTitle: (range) => `${range.start}/${range.end}`,
  formatDay: (date) => date,
  formatTime: (time) => time,
  formatWeekday: (date) => String(weekday(date)),
};

const events: EventCalendarProps["events"] = [
  { id: "standup", title: "Standup", start: "2026-12-02T09:00", end: "2026-12-02T09:15", color: 1 },
  {
    id: "review",
    title: "Design review",
    start: "2026-12-02T14:00",
    end: "2026-12-02T15:00",
    color: 3,
  },
  {
    id: "offsite",
    title: "Team offsite",
    start: "2026-12-03",
    end: "2026-12-03",
    allDay: true,
    color: 7,
  },
  { id: "retro", title: "Retro", start: "2026-12-04T16:00", end: "2026-12-04T17:00", color: 2 },
];

const shared = {
  title: "Team calendar",
  headingLevel: 3,
  events,
  defaultDate: "2026-12-02",
  viewLabels: { month: "Month", week: "Week", day: "Day", agenda: "Agenda" },
  previousLabel: "Previous",
  nextLabel: "Next",
  allDayLabel: "All day",
} satisfies Partial<EventCalendarProps>;

export const eventCalendarExamples: UsageExampleSet = {
  "mark-today": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <EventCalendar
          {...shared}
          {...readable}
          today="2026-12-02"
          todayLabel="Today"
          views={["agenda"]}
          defaultView="agenda"
        />
      </div>
    ),
    // No today, and every date and time printed the way it is stored.
    Dont: () => (
      <div style={page}>
        <EventCalendar {...shared} {...raw} views={["agenda"]} defaultView="agenda" />
      </div>
    ),
  },

  "fit-the-view": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <EventCalendar
          {...shared}
          {...readable}
          today="2026-12-02"
          views={["agenda", "month"]}
          defaultView="agenda"
        />
      </div>
    ),
    // A week of hours in a narrow column: each day a sliver, scrolled sideways.
    Dont: () => (
      <div style={page}>
        <EventCalendar
          {...shared}
          {...readable}
          today="2026-12-02"
          views={["week"]}
          defaultView="week"
          dayStartHour={8}
          dayEndHour={12}
        />
      </div>
    ),
  },
};
