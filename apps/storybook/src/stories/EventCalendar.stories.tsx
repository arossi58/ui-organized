import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import {
  EventCalendar,
  type EventCalendarEvent,
  type EventCalendarProps,
  type EventCalendarRange,
} from "@ui-organized/react-blocks";

// ── The caller's formatting ─────────────────────────────────────────────────
// The calendar formats nothing. A page would use its own locale's formats;
// these are written out so every screenshot reads the same anywhere.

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

/** The parts of `YYYY-MM-DD`, read by hand: no `Date`, so no time zone. */
const calendarDateParts = (date: string) => {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number) as [number, number, number];
  return { year, month, day };
};

/** The day of the week, 0 for Sunday (Sakamoto's method). */
const dayOfWeek = (date: string) => {
  const { year, month, day } = calendarDateParts(date);
  const y = month < 3 ? year - 1 : year;
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4][month - 1]!;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t + day) % 7;
};

const formatDay = (date: string) => {
  const { month, day } = calendarDateParts(date);
  return `${WEEKDAYS[dayOfWeek(date)]} ${day} ${MONTHS[month - 1]}`;
};

const formatTitle = (range: EventCalendarRange) => {
  const { year, month } = calendarDateParts(range.date);
  if (range.view === "day") return `${formatDay(range.date)} ${year}`;
  if (range.view === "week") {
    const a = calendarDateParts(range.start);
    const b = calendarDateParts(range.end);
    return a.month === b.month
      ? `${a.day} to ${b.day} ${MONTHS[b.month - 1]} ${b.year}`
      : `${a.day} ${MONTHS[a.month - 1]} to ${b.day} ${MONTHS[b.month - 1]} ${b.year}`;
  }
  return `${MONTHS[month - 1]} ${year}`;
};

const formatTime = (time: string) => {
  const [h, m] = time.split(":").map(Number) as [number, number];
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 || h === 24 ? "am" : "pm"}`;
};

const formats = {
  formatTitle,
  formatDay,
  formatTime,
  formatWeekday: (date: string, style: "short" | "long") =>
    style === "short" ? WEEKDAYS[dayOfWeek(date)]!.slice(0, 3) : WEEKDAYS[dayOfWeek(date)]!,
};

// ── The caller's events ─────────────────────────────────────────────────────

const TODAY = "2026-12-02";

const EVENTS: EventCalendarEvent[] = [
  {
    id: "planning",
    title: "Sprint planning",
    start: "2026-11-30T09:30",
    end: "2026-11-30T11:00",
    color: 1,
    description: "Room 4",
  },
  {
    id: "launch",
    title: "Product launch",
    start: "2026-12-01",
    end: "2026-12-01",
    allDay: true,
    color: 2,
  },
  { id: "standup", title: "Standup", start: "2026-12-02T09:00", end: "2026-12-02T09:15", color: 1 },
  {
    id: "review",
    title: "Design review",
    start: "2026-12-02T09:30",
    end: "2026-12-02T11:00",
    color: 3,
    description: "Studio",
  },
  { id: "pairing", title: "Pairing", start: "2026-12-02T10:00", end: "2026-12-02T11:30", color: 4 },
  {
    id: "lunch",
    title: "Team lunch",
    start: "2026-12-02T12:30",
    end: "2026-12-02T13:30",
    color: 5,
    description: "Corner café",
  },
  {
    id: "rota",
    title: "Support rota",
    start: "2026-12-02T15:00",
    end: "2026-12-02T17:00",
    color: 6,
  },
  {
    id: "offsite",
    title: "Team offsite",
    start: "2026-12-03",
    end: "2026-12-04",
    allDay: true,
    color: 7,
  },
  {
    id: "early",
    title: "Call with Lisbon",
    start: "2026-12-03T06:30",
    end: "2026-12-03T07:30",
    color: 8,
  },
  {
    id: "workshop",
    title: "Writing workshop",
    start: "2026-12-04T14:00",
    end: "2026-12-04T16:00",
    color: 3,
  },
  { id: "retro", title: "Retro", start: "2026-12-07T16:00", end: "2026-12-07T17:00", color: 1 },
  { id: "demo", title: "Demo day", start: "2026-12-10T13:00", end: "2026-12-10T15:00", color: 2 },
  {
    id: "holiday",
    title: "Office closed",
    start: "2026-12-24",
    end: "2026-12-26",
    allDay: true,
    color: 5,
  },
  {
    id: "deploy",
    title: "Late deploy",
    start: "2026-12-16T22:00",
    end: "2026-12-17T01:00",
    color: 6,
  },
];

const VIEW_LABELS = { month: "Month", week: "Week", day: "Day", agenda: "Agenda" };

const shared: Omit<EventCalendarProps, "date" | "defaultDate"> = {
  title: "Team calendar",
  events: EVENTS,
  viewLabels: VIEW_LABELS,
  previousLabel: "Previous",
  nextLabel: "Next",
  todayLabel: "Today",
  today: TODAY,
  now: "10:30",
  allDayLabel: "All day",
  noEventsLabel: "No events",
  ...formats,
};

const page = { padding: 32 };

/** A page that opens events: it shows the last one pressed under the calendar. */
function Opening(props: Partial<EventCalendarProps>) {
  const [opened, setOpened] = useState<string>();
  const title = EVENTS.find((event) => event.id === opened)?.title;
  return (
    <div style={page}>
      <EventCalendar
        {...shared}
        defaultDate={TODAY}
        onEventActivate={setOpened}
        actions={<Button size="sm">New event</Button>}
        {...(props as object)}
      />
      <p data-testid="opened" className="text-default-body-small" style={{ marginBlockStart: 16 }}>
        {title ? `Opened: ${title}` : "Nothing opened"}
      </p>
    </div>
  );
}

const meta: Meta<typeof EventCalendar> = {
  title: "Components/App Blocks/EventCalendar",
  component: EventCalendar,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A calendar of events in a month grid, a week or day of hours, or an agenda list.",
      },
    },
  },
  argTypes: {
    defaultView: { control: "inline-radio", options: ["month", "week", "day", "agenda"] },
  },
};

export default meta;
type Story = StoryObj<typeof EventCalendar>;

export const Inspect: Story = {
  tags: ["dev"],
  args: { ...shared, defaultDate: TODAY, defaultView: "month" },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/** The month, today marked, a busy day folding into "more", and events that open. */
export const Month: Story = {
  render: () => <Opening data-testid="calendar-month" />,
};

/** A week of hours: overlapping events in lanes, an all-day row, the now line and an early call clipped to the top. */
export const Week: Story = {
  render: () => <Opening data-testid="calendar-week" defaultView="week" />,
};

/** One day, with hours that can be pressed to add an event there. */
export const Day: Story = {
  render: function Render() {
    const [slot, setSlot] = useState<string>();
    return (
      <div style={page}>
        <EventCalendar
          {...shared}
          data-testid="calendar-day"
          defaultDate={TODAY}
          defaultView="day"
          onSlotActivate={setSlot}
          onEventActivate={() => {}}
        />
        <p data-testid="slot" className="text-default-body-small" style={{ marginBlockStart: 16 }}>
          {slot ? `New event at ${slot}` : "No slot chosen"}
        </p>
      </div>
    );
  },
};

/** The days that have events, each under its date. */
export const Agenda: Story = {
  render: () => <Opening data-testid="calendar-agenda" defaultView="agenda" />,
};

/** A narrow column: events are bars of colour in the month, still named, and the week scrolls inside itself. */
export const Narrow: Story = {
  render: () => (
    <div style={{ ...page, maxInlineSize: 390, boxSizing: "border-box" }}>
      <EventCalendar
        {...shared}
        data-testid="calendar-narrow"
        defaultDate={TODAY}
        views={["month", "week", "agenda"]}
        onEventActivate={() => {}}
      />
    </div>
  ),
};

/** The week in a narrow column: seven columns of at least 7rem scroll under a gutter that stays put. */
export const NarrowWeek: Story = {
  render: () => (
    <div style={{ ...page, maxInlineSize: 360, boxSizing: "border-box" }}>
      <EventCalendar
        {...shared}
        data-testid="calendar-narrow-week"
        defaultDate={TODAY}
        defaultView="week"
        onEventActivate={() => {}}
      />
    </div>
  ),
};
