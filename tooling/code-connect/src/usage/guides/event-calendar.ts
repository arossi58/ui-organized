import type { UsageGuide } from "../types.js";

export const eventCalendarUsage: UsageGuide = {
  slug: "event-calendar",
  codeName: "EventCalendar",
  summary:
    "A calendar of your events in a month grid, a week or day of hours, or an agenda of the days that have events. It places events and reports moves; you hold the events and format every date and time.",
  useWhen: [
    "People plan around dates and times, and need to see what falls on which day.",
    "Events overlap or run across several days, and a list alone hides that.",
    "People switch between an overview of the month and the hours of one day.",
  ],
  avoid: [
    {
      text: "Picking one date or a range of dates for a form.",
      instead: ["date-input", "calendar"],
    },
    {
      text: "A record of things that already happened, newest first.",
      instead: ["timeline"],
    },
    {
      text: "A long schedule of tasks with their dependencies.",
      instead: ["gantt-chart"],
    },
  ],
  guidance: [
    {
      do: "Pass `today` and the formatters for the reader's own locale, so the dates read the way they expect.",
      dont: "Leave today unmarked, or write dates in a format the reader has to decode.",
      example: "mark-today",
    },
    {
      do: "Open on the view that fits the job: `agenda` in a narrow column, `week` for planning hours.",
      dont: "Squeeze a week of hours into a narrow column, where every event is a sliver.",
      example: "fit-the-view",
    },
    {
      do: "Give each calendar its own `color`, and say which is which beside the calendar.",
      dont: "Rely on colour alone to tell calendars apart. The event's name says nothing about colour.",
    },
    {
      do: "Load events from `onRangeChange`, which runs once on mount and again after every move.",
      dont: "Load every event you have up front and leave the calendar to show a fraction of them.",
    },
  ],
  accessibility: [
    "The calendar is a section named by its title. The month is a table captioned by the range, with a header for each weekday.",
    "Every event is named in full by `eventLabel`: its title, start and end. Write the formatters for the reader's language.",
    "Events and days are tabbed to row by row, with no arrow-key grid and no dragging. Change an event's time in a form or a dialog.",
    "A move to another month, week or day is said in a polite live region. A day's more opens that day and moves focus to its heading.",
  ],
  content: [
    "Keep view labels to one word each, such as Month, Week, Day and Agenda.",
    "Name Previous and Next for what they move, such as Previous month, when the view is fixed.",
    "Event titles are cut short in the month grid. Put the most telling word first.",
  ],
  related: [
    { slug: "calendar", when: "the reader picks a date rather than reads a schedule." },
    { slug: "gantt-chart", when: "the work is tasks over weeks, with their order." },
    { slug: "timeline", when: "the events are history, not plans." },
  ],
};
