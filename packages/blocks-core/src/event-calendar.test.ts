import { afterEach, describe, expect, it, vi } from "vitest";
import type { BlockCalendarEventData } from "./collab.js";
import {
  EVENT_CALENDAR_DEFAULTS,
  EVENT_CALENDAR_LABELS,
  EVENT_CALENDAR_MIN_EVENT_HOURS,
  EVENT_CALENDAR_VIEWS,
  addDays,
  addMonths,
  blockEventCalendarStyles,
  calendarAgendaDays,
  calendarColumns,
  calendarDateParts,
  calendarDatePart,
  calendarDayNumber,
  calendarEventDays,
  calendarEventName,
  calendarEventTime,
  calendarHours,
  calendarMinutes,
  calendarNowOffset,
  calendarRange,
  calendarSlot,
  calendarTime,
  calendarTimePart,
  calendarView,
  compareDates,
  dayOfWeek,
  daysBetween,
  endOfMonth,
  eventsOnDay,
  formatCalendarMore,
  formatEventLabel,
  hasAllDayEvents,
  isAllDayEvent,
  layoutDay,
  monthCellEvents,
  monthGrid,
  sameMonth,
  shiftCalendarDate,
  startOfMonth,
  startOfWeek,
  weekDays,
} from "./event-calendar.js";

const event = (
  id: string,
  start: string,
  end: string,
  extra: Partial<BlockCalendarEventData> = {},
): BlockCalendarEventData => ({ id, title: id, start, end, ...extra });

const ids = (list: { event: { id: string } }[]) => list.map((entry) => entry.event.id);

describe("blockEventCalendarStyles", () => {
  it("names the view, month by default", () => {
    expect(blockEventCalendarStyles()).toBe("block-event-calendar block-event-calendar--month");
    for (const view of EVENT_CALENDAR_VIEWS) {
      expect(blockEventCalendarStyles({ view })).toBe(
        `block-event-calendar block-event-calendar--${view}`,
      );
    }
  });

  it("offers the four views in order, and English defaults", () => {
    expect(EVENT_CALENDAR_VIEWS).toEqual(["month", "week", "day", "agenda"]);
    expect(EVENT_CALENDAR_LABELS).toEqual({
      view: "View",
      event: "{title}, {start} to {end}",
      more: "{count} more",
      continued: "Continued",
    });
    expect(EVENT_CALENDAR_DEFAULTS).toEqual({
      maxEventsPerDay: 3,
      weekStartsOn: 1,
      dayStartHour: 7,
      dayEndHour: 19,
    });
  });
});

describe("dates", () => {
  afterEach(() => vi.useRealTimers());

  it("reads a date's parts by hand, from a date or a date and time", () => {
    expect(calendarDateParts("2026-11-30")).toEqual({ year: 2026, month: 11, day: 30 });
    expect(calendarDateParts("2026-03-04T09:30")).toEqual({ year: 2026, month: 3, day: 4 });
    expect(() => calendarDateParts("30/11/2026")).toThrow(RangeError);
    expect(calendarDatePart("2026-03-04T09:30")).toBe("2026-03-04");
    expect(calendarTimePart("2026-03-04T09:30")).toBe("09:30");
    expect(calendarTimePart("2026-03-04")).toBeUndefined();
  });

  it("counts minutes and writes them back", () => {
    expect(calendarMinutes("00:00")).toBe(0);
    expect(calendarMinutes("09:30")).toBe(570);
    expect(calendarMinutes("23:59")).toBe(1439);
    expect(calendarTime(570)).toBe("09:30");
    expect(calendarTime(1440)).toBe("24:00");
    expect(() => calendarMinutes("noon")).toThrow(RangeError);
  });

  it("adds days across months, years and leap days", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2100-02-28", 1)).toBe("2100-03-01");
    expect(addDays("2000-02-28", 1)).toBe("2000-02-29");
    expect(addDays("1970-01-01", -1)).toBe("1969-12-31");
    expect(addDays("2026-03-29", 0)).toBe("2026-03-29");
    expect(addDays("2026-01-01", 365)).toBe("2027-01-01");
  });

  it("adds months, keeping the day or clamping it to the month's last", () => {
    expect(addMonths("2026-11-15", 1)).toBe("2026-12-15");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(addMonths("2026-05-31", 13)).toBe("2027-06-30");
    expect(addMonths("2026-05-31", -24)).toBe("2024-05-31");
  });

  it("compares and counts days, ignoring times", () => {
    expect(compareDates("2026-11-30", "2026-12-01")).toBe(-1);
    expect(compareDates("2026-12-01", "2026-11-30")).toBe(1);
    expect(compareDates("2026-12-01T23:00", "2026-12-01T01:00")).toBe(0);
    expect(daysBetween("2026-11-30", "2026-12-07")).toBe(7);
    expect(daysBetween("2026-12-07", "2026-11-30")).toBe(-7);
  });

  it("knows the day of the week, whatever the reader's time zone", () => {
    // A Date would put these on another day west of Greenwich; nothing here makes one.
    vi.stubEnv("TZ", "America/Los_Angeles");
    expect(dayOfWeek("1970-01-01")).toBe(4);
    expect(dayOfWeek("2026-11-30")).toBe(1);
    expect(dayOfWeek("2026-12-06")).toBe(0);
    expect(dayOfWeek("2026-12-05")).toBe(6);
    expect(dayOfWeek("1969-12-31")).toBe(3);
    expect(dayOfWeek("2026-03-29")).toBe(0);
    vi.unstubAllEnvs();
  });

  it("finds a week's first day for any first weekday", () => {
    // Wednesday 2 December 2026.
    expect(startOfWeek("2026-12-02")).toBe("2026-11-30");
    expect(startOfWeek("2026-12-02", 1)).toBe("2026-11-30");
    expect(startOfWeek("2026-12-02", 0)).toBe("2026-11-29");
    expect(startOfWeek("2026-12-02", 6)).toBe("2026-11-28");
    expect(startOfWeek("2026-12-02", 3)).toBe("2026-12-02");
    expect(startOfWeek("2026-11-30", 1)).toBe("2026-11-30");
    expect(startOfWeek("2026-11-29", 1)).toBe("2026-11-23");
    expect(weekDays("2026-12-02")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(weekDays("2026-12-02", 0)[0]).toBe("2026-11-29");
  });

  it("finds a month's first and last days", () => {
    expect(startOfMonth("2026-11-17")).toBe("2026-11-01");
    expect(endOfMonth("2026-11-17")).toBe("2026-11-30");
    expect(endOfMonth("2028-02-10")).toBe("2028-02-29");
    expect(endOfMonth("2026-12-01")).toBe("2026-12-31");
    expect(sameMonth("2026-11-01", "2026-11-30")).toBe(true);
    expect(sameMonth("2026-11-30", "2026-12-01")).toBe(false);
    expect(sameMonth("2025-11-30", "2026-11-30")).toBe(false);
  });

  it("lays a month out as whole weeks, the days outside it included", () => {
    const weeks = monthGrid("2026-11-17");
    // November 2026 starts on a Sunday: Monday weeks start on 26 October.
    expect(weeks).toHaveLength(6);
    expect(weeks[0]![0]).toBe("2026-10-26");
    expect(weeks[0]![6]).toBe("2026-11-01");
    expect(weeks[5]![6]).toBe("2026-12-06");
    for (const week of weeks) expect(week).toHaveLength(7);
    // The same month from Sunday is five weeks.
    const sunday = monthGrid("2026-11-17", 0);
    expect(sunday).toHaveLength(5);
    expect(sunday[0]![0]).toBe("2026-11-01");
    expect(sunday[4]![6]).toBe("2026-12-05");
    // February 2027 fills exactly four Monday weeks.
    const february = monthGrid("2027-02-01", 1);
    expect(february).toHaveLength(4);
    expect(february[0]![0]).toBe("2027-02-01");
    expect(february[3]![6]).toBe("2027-02-28");
  });

  it("writes the day of the month without a leading zero", () => {
    expect(calendarDayNumber("2026-12-01")).toBe("1");
    expect(calendarDayNumber("2026-12-31T10:00")).toBe("31");
  });
});

describe("views", () => {
  it("shows the view asked for when it is offered, and the first offered otherwise", () => {
    expect(calendarView(undefined)).toBe("month");
    expect(calendarView("week")).toBe("week");
    expect(calendarView("week", ["day", "agenda"])).toBe("day");
    expect(calendarView("agenda", ["day", "agenda"])).toBe("agenda");
    expect(calendarView("week", [])).toBe("week");
  });

  it("names the days each view shows", () => {
    expect(calendarRange("month", "2026-11-17")).toEqual({
      start: "2026-10-26",
      end: "2026-12-06",
      view: "month",
      date: "2026-11-17",
    });
    expect(calendarRange("week", "2026-12-02")).toEqual({
      start: "2026-11-30",
      end: "2026-12-06",
      view: "week",
      date: "2026-12-02",
    });
    expect(calendarRange("week", "2026-12-02", 0)).toMatchObject({
      start: "2026-11-29",
      end: "2026-12-05",
    });
    expect(calendarRange("day", "2026-12-02T10:00")).toEqual({
      start: "2026-12-02",
      end: "2026-12-02",
      view: "day",
      date: "2026-12-02",
    });
    expect(calendarRange("agenda", "2026-12-02")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
      view: "agenda",
      date: "2026-12-02",
    });
  });

  it("moves by a month, a week or a day", () => {
    expect(shiftCalendarDate("month", "2026-01-31", 1)).toBe("2026-02-28");
    expect(shiftCalendarDate("agenda", "2026-12-02", -1)).toBe("2026-11-02");
    expect(shiftCalendarDate("week", "2026-12-02", 1)).toBe("2026-12-09");
    expect(shiftCalendarDate("week", "2026-12-02", -1)).toBe("2026-11-25");
    expect(shiftCalendarDate("day", "2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftCalendarDate("day", "2026-12-01", -1)).toBe("2026-11-30");
  });

  it("lays out a column per day", () => {
    expect(calendarColumns("day", "2026-12-02")).toEqual(["2026-12-02"]);
    expect(calendarColumns("week", "2026-12-02")).toHaveLength(7);
    expect(calendarColumns("week", "2026-12-02", 0)[0]).toBe("2026-11-29");
  });

  it("labels the hours shown, keeping them inside one day", () => {
    expect(calendarHours()).toHaveLength(12);
    expect(calendarHours()[0]).toBe("07:00");
    expect(calendarHours()[11]).toBe("18:00");
    expect(calendarHours(0, 24)).toHaveLength(24);
    expect(calendarHours(9, 9)).toEqual(["09:00"]);
    expect(calendarHours(-3, 30)).toHaveLength(24);
  });

  it("places the now line in hours from the first shown, or nowhere outside them", () => {
    expect(calendarNowOffset("10:30")).toBe(3.5);
    expect(calendarNowOffset("07:00")).toBe(0);
    expect(calendarNowOffset("19:00")).toBe(12);
    expect(calendarNowOffset("06:59")).toBeUndefined();
    expect(calendarNowOffset("19:01")).toBeUndefined();
    expect(calendarNowOffset("01:00", 0, 24)).toBe(1);
  });

  it("writes an hour slot as a date and time", () => {
    expect(calendarSlot("2026-12-02", "09:00")).toBe("2026-12-02T09:00");
  });
});

describe("events", () => {
  it("is all-day when it says so, or has no time", () => {
    expect(isAllDayEvent({ start: "2026-12-02" })).toBe(true);
    expect(isAllDayEvent({ start: "2026-12-02T09:00", allDay: true })).toBe(true);
    expect(isAllDayEvent({ start: "2026-12-02T09:00" })).toBe(false);
  });

  it("knows an event's first and last day", () => {
    expect(calendarEventDays(event("a", "2026-12-02", "2026-12-04"))).toEqual({
      first: "2026-12-02",
      last: "2026-12-04",
    });
    // Ends at midnight: the next day holds none of it.
    expect(calendarEventDays(event("b", "2026-12-02T22:00", "2026-12-03T00:00"))).toEqual({
      first: "2026-12-02",
      last: "2026-12-02",
    });
    expect(calendarEventDays(event("c", "2026-12-02T22:00", "2026-12-03T02:00"))).toEqual({
      first: "2026-12-02",
      last: "2026-12-03",
    });
    // An end before the start is the start day alone.
    expect(calendarEventDays(event("d", "2026-12-04", "2026-12-02"))).toEqual({
      first: "2026-12-04",
      last: "2026-12-04",
    });
  });

  it("lists a day's events all-day first, then by start, longer first, then as given", () => {
    const events = [
      event("late", "2026-12-02T15:00", "2026-12-02T16:00"),
      event("early", "2026-12-02T09:00", "2026-12-02T09:30"),
      event("long", "2026-12-02T09:00", "2026-12-02T11:00"),
      event("trip", "2026-12-01", "2026-12-03"),
      event("tie", "2026-12-02T15:00", "2026-12-02T16:00"),
      event("holiday", "2026-12-02", "2026-12-02", { allDay: true }),
      event("other day", "2026-12-03T09:00", "2026-12-03T10:00"),
    ];
    const day = eventsOnDay(events, "2026-12-02");
    expect(ids(day)).toEqual(["trip", "holiday", "long", "early", "late", "tie"]);
    expect(day[0]).toMatchObject({ allDay: true, continuesBefore: true, continuesAfter: true });
    expect(day[1]).toMatchObject({ allDay: true, continuesBefore: false, continuesAfter: false });
    expect(day[2]).toMatchObject({ allDay: false, continuesBefore: false, continuesAfter: false });
    expect(ids(eventsOnDay(events, "2026-12-01"))).toEqual(["trip"]);
    expect(eventsOnDay(events, "2026-12-01")[0]).toMatchObject({
      continuesBefore: false,
      continuesAfter: true,
    });
    expect(ids(eventsOnDay(events, "2026-12-04"))).toEqual([]);
  });

  it("puts an overnight event on both days, at midnight on the second", () => {
    const events = [
      event("morning", "2026-12-03T01:00", "2026-12-03T02:00"),
      event("night", "2026-12-02T22:00", "2026-12-03T06:00"),
    ];
    expect(ids(eventsOnDay(events, "2026-12-03"))).toEqual(["night", "morning"]);
    expect(eventsOnDay(events, "2026-12-03")[0]).toMatchObject({
      allDay: false,
      continuesBefore: true,
      continuesAfter: false,
    });
  });

  it("places timed events in lanes, clipped to the hours shown", () => {
    const events = [
      event("a", "2026-12-02T09:00", "2026-12-02T10:30"),
      event("b", "2026-12-02T09:30", "2026-12-02T10:00"),
      event("c", "2026-12-02T10:00", "2026-12-02T11:00"),
      event("d", "2026-12-02T12:00", "2026-12-02T13:00"),
      event("all day", "2026-12-02", "2026-12-02"),
    ];
    const placed = layoutDay(events, "2026-12-02");
    expect(ids(placed)).toEqual(["a", "b", "c", "d"]);
    expect(placed.map(({ start, end, lane, lanes }) => ({ start, end, lane, lanes }))).toEqual([
      { start: 2, end: 3.5, lane: 0, lanes: 2 },
      { start: 2.5, end: 3, lane: 1, lanes: 2 },
      // b has ended by 10:00, so c takes its lane; a's cluster is still open.
      { start: 3, end: 4, lane: 1, lanes: 2 },
      { start: 5, end: 6, lane: 0, lanes: 1 },
    ]);
    for (const p of placed) expect(p).toMatchObject({ clippedStart: false, clippedEnd: false });
  });

  it("opens a third lane only when three overlap at once", () => {
    const events = [
      event("a", "2026-12-02T09:00", "2026-12-02T12:00"),
      event("b", "2026-12-02T09:00", "2026-12-02T10:00"),
      event("c", "2026-12-02T09:30", "2026-12-02T10:30"),
      event("d", "2026-12-02T10:00", "2026-12-02T11:00"),
    ];
    expect(layoutDay(events, "2026-12-02").map((p) => [p.event.id, p.lane, p.lanes])).toEqual([
      ["a", 0, 3],
      ["b", 1, 3],
      ["c", 2, 3],
      ["d", 1, 3],
    ]);
  });

  it("clips an event beyond the hours shown, and keeps it tall enough to press", () => {
    const events = [
      event("early", "2026-12-02T05:00", "2026-12-02T08:00"),
      event("before", "2026-12-02T05:00", "2026-12-02T06:00"),
      event("late", "2026-12-02T18:30", "2026-12-02T21:00"),
      event("after", "2026-12-02T20:00", "2026-12-02T21:00"),
      event("instant", "2026-12-02T12:00", "2026-12-02T12:00"),
    ];
    const placed = Object.fromEntries(layoutDay(events, "2026-12-02").map((p) => [p.event.id, p]));
    expect(placed.early).toMatchObject({ start: 0, end: 1, clippedStart: true, clippedEnd: false });
    expect(placed.before).toMatchObject({
      start: 0,
      end: EVENT_CALENDAR_MIN_EVENT_HOURS,
      clippedStart: true,
      clippedEnd: true,
    });
    expect(placed.late).toMatchObject({
      start: 11.5,
      end: 12,
      clippedStart: false,
      clippedEnd: true,
    });
    expect(placed.after).toMatchObject({
      start: 11.5,
      end: 12,
      clippedStart: true,
      clippedEnd: true,
    });
    expect(placed.instant).toMatchObject({ start: 5, end: 5.5 });
  });

  it("places an overnight event to the edges on each of its days", () => {
    const night = [event("night", "2026-12-02T22:00", "2026-12-03T06:00")];
    expect(layoutDay(night, "2026-12-02", 0, 24)[0]).toMatchObject({
      start: 22,
      end: 24,
      continuesAfter: true,
      clippedEnd: false,
    });
    expect(layoutDay(night, "2026-12-03", 0, 24)[0]).toMatchObject({
      start: 0,
      end: 6,
      continuesBefore: true,
      clippedStart: false,
    });
    expect(layoutDay(night, "2026-12-03")[0]).toMatchObject({
      start: 0,
      end: 0.5,
      clippedStart: true,
    });
  });

  it("lists up to the most a month cell shows, and counts the rest", () => {
    const events = ["a", "b", "c", "d", "e"].map((id, i) =>
      event(id, `2026-12-02T0${i + 1}:00`, `2026-12-02T0${i + 1}:30`),
    );
    const cell = monthCellEvents(events, "2026-12-02");
    expect(ids(cell.shown)).toEqual(["a", "b", "c"]);
    expect(cell.more).toBe(2);
    expect(monthCellEvents(events, "2026-12-02", 5).more).toBe(0);
    expect(monthCellEvents(events, "2026-12-02", 0)).toMatchObject({ shown: [], more: 5 });
    expect(monthCellEvents(events, "2026-12-03")).toEqual({ shown: [], more: 0 });
  });

  it("lists the agenda's days that have events", () => {
    const events = [
      event("b", "2026-12-04T09:00", "2026-12-04T10:00"),
      event("a", "2026-12-02", "2026-12-03"),
      event("outside", "2026-11-20T09:00", "2026-11-20T10:00"),
    ];
    const days = calendarAgendaDays(events, { start: "2026-12-01", end: "2026-12-31" });
    expect(days.map((d) => [d.date, ids(d.events)])).toEqual([
      ["2026-12-02", ["a"]],
      ["2026-12-03", ["a"]],
      ["2026-12-04", ["b"]],
    ]);
    expect(calendarAgendaDays([], { start: "2026-12-01", end: "2026-12-31" })).toEqual([]);
  });

  it("knows whether any shown day has an all-day event", () => {
    const events = [
      event("a", "2026-12-02", "2026-12-02"),
      event("b", "2026-12-09T09:00", "2026-12-09T10:00"),
    ];
    expect(hasAllDayEvents(events, weekDays("2026-12-02"))).toBe(true);
    expect(hasAllDayEvents(events, weekDays("2026-12-09"))).toBe(false);
  });
});

describe("words", () => {
  const formatTime = (time: string) => `<${time}>`;
  const formatDay = (date: string) => `[${date}]`;

  it("fills an event's template and the more count", () => {
    expect(
      formatEventLabel("{title}, {start} to {end}", { title: "Standup", start: "9", end: "10" }),
    ).toBe("Standup, 9 to 10");
    expect(
      formatEventLabel("{start}–{end}: {title} ({title})", { title: "A", start: "1", end: "2" }),
    ).toBe("1–2: A (A)");
    expect(formatCalendarMore("{count} more", 2)).toBe("2 more");
    expect(formatCalendarMore("+{count}", 12)).toBe("+12");
  });

  it("never fills in a title's own braces", () => {
    expect(
      formatEventLabel("{title}, {start} to {end}", { title: "Plan {end}", start: "9", end: "10" }),
    ).toBe("Plan {end}, 9 to 10");
  });

  it("names a timed event by its times, and one over days by its days and times", () => {
    const opts = { formatTime, formatDay, allDayLabel: "All day" };
    const one = event("Standup", "2026-12-02T09:00", "2026-12-02T09:15");
    expect(calendarEventName({ event: one, allDay: false, continuesBefore: false }, opts)).toBe(
      "Standup, <09:00> to <09:15>",
    );
    const night = event("Deploy", "2026-12-02T22:00", "2026-12-03T02:00");
    expect(calendarEventName({ event: night, allDay: false, continuesBefore: false }, opts)).toBe(
      "Deploy, [2026-12-02], <22:00> to [2026-12-03], <02:00>",
    );
    expect(calendarEventName({ event: night, allDay: false, continuesBefore: true }, opts)).toBe(
      "Deploy, [2026-12-02], <22:00> to [2026-12-03], <02:00>, Continued",
    );
  });

  it("names an all-day event by the words for all day, and its days when it spans several", () => {
    const opts = { formatTime, formatDay, allDayLabel: "All day", continuedLabel: "cont." };
    const holiday = event("Holiday", "2026-12-25", "2026-12-25");
    expect(calendarEventName({ event: holiday, allDay: true, continuesBefore: false }, opts)).toBe(
      "Holiday, All day",
    );
    const trip = event("Trip", "2026-12-02", "2026-12-04");
    expect(calendarEventName({ event: trip, allDay: true, continuesBefore: true }, opts)).toBe(
      "Trip, [2026-12-02] to [2026-12-04], All day, cont.",
    );
    expect(
      calendarEventName(
        { event: trip, allDay: true, continuesBefore: false },
        { formatTime, formatDay, eventLabel: "{title} ({start}–{end})" },
      ),
    ).toBe("Trip ([2026-12-02]–[2026-12-04])");
  });

  it("shows a timed event's start, or its start and end, and nothing for an all-day one", () => {
    const one = event("Standup", "2026-12-02T09:00", "2026-12-02T09:15");
    expect(calendarEventTime({ event: one, allDay: false }, formatTime, "short")).toBe("<09:00>");
    expect(calendarEventTime({ event: one, allDay: false }, formatTime, "range")).toBe(
      "<09:00> – <09:15>",
    );
    expect(calendarEventTime({ event: one, allDay: true }, formatTime, "range")).toBeUndefined();
  });
});
