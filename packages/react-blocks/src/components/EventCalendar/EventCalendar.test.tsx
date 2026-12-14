// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { calendarDateParts, dayOfWeek } from "@ui-organized/blocks-core";
import {
  EventCalendar,
  type EventCalendarEvent,
  type EventCalendarProps,
  type EventCalendarRange,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The view switch is a zag segment group, which finds its parts by escaped id
// and measures them; jsdom has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Hydrate the server markup of `ui`, and fail on any console error. */
async function hydrates(ui: React.ReactElement, note: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  el.innerHTML = renderToString(ui);
  document.body.appendChild(el);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(el, ui);
  });
  expect(errors, note).not.toHaveBeenCalled();
  errors.mockRestore();
  host = el;
  unmount = () => root!.unmount();
  return el;
}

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

const formatDay = (date: string) => {
  const { month, day } = calendarDateParts(date);
  return `${WEEKDAYS[dayOfWeek(date)]} ${day} ${MONTHS[month - 1]}`;
};
const formats = {
  formatTitle: (range: EventCalendarRange) => {
    const { year, month } = calendarDateParts(range.date);
    if (range.view === "day") return formatDay(range.date);
    if (range.view === "week") return `${formatDay(range.start)} to ${formatDay(range.end)}`;
    return `${MONTHS[month - 1]} ${year}`;
  },
  formatWeekday: (date: string, style: "short" | "long") =>
    style === "short" ? WEEKDAYS[dayOfWeek(date)]!.slice(0, 3) : WEEKDAYS[dayOfWeek(date)]!,
  formatDay,
  formatTime: (time: string) => time,
};

const viewLabels = { month: "Month", week: "Week", day: "Day", agenda: "Agenda" };

const events: EventCalendarEvent[] = [
  { id: "standup", title: "Standup", start: "2026-12-02T09:00", end: "2026-12-02T09:30", color: 2 },
  {
    id: "review",
    title: "Design review",
    start: "2026-12-02T09:15",
    end: "2026-12-02T10:30",
    description: "Room 2",
  },
  { id: "lunch", title: "Lunch", start: "2026-12-02T12:00", end: "2026-12-02T13:00" },
  { id: "retro", title: "Retro", start: "2026-12-02T16:00", end: "2026-12-02T17:00" },
  {
    id: "offsite",
    title: "Offsite",
    start: "2026-12-03",
    end: "2026-12-04",
    allDay: true,
    color: 5,
  },
  { id: "early", title: "Early call", start: "2026-12-04T06:00", end: "2026-12-04T07:30" },
];

const base: EventCalendarProps = {
  title: "Team calendar",
  events,
  defaultDate: "2026-12-02",
  viewLabels,
  previousLabel: "Previous",
  nextLabel: "Next",
  allDayLabel: "All day",
  ...formats,
};

const cal = (props: Partial<EventCalendarProps> = {}) => (
  <EventCalendar {...base} {...(props as object)} />
);

const text = (el: Element | null | undefined) => el?.textContent ?? "";
const names = (el: Element) =>
  [...el.querySelectorAll(".block-event-calendar__event-name")].map((n) => n.textContent);

/** Choose a view as a click does. */
async function pickView(el: Element, value: string) {
  const input = [...el.querySelectorAll<HTMLInputElement>("input[type='radio']")].find(
    (entry) => entry.value === value,
  );
  if (!input) throw new Error(`no view "${value}"`);
  await act(async () => input.click());
}

const button = (el: Element, selector: string) => el.querySelector<HTMLButtonElement>(selector)!;
const click = (target: HTMLElement) => act(async () => target.click());

describe("EventCalendar", () => {
  it("is a section named by its title, with the range under it and a month table", async () => {
    const { el } = await render(cal());
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("block-event-calendar block-event-calendar--month");
    const title = root.querySelector(".block-event-calendar__title")!;
    expect(title.tagName).toBe("H2");
    expect(text(title)).toBe("Team calendar");
    expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    const range = root.querySelector(".block-event-calendar__range")!;
    expect(text(range)).toBe("December 2026");
    expect(range.getAttribute("tabindex")).toBe("-1");
    expect([...root.children].map((c) => c.className)).toEqual([
      "block-event-calendar__header",
      "block-event-calendar__status",
      "block-event-calendar__body",
    ]);
    // The live region starts empty.
    expect(text(root.querySelector("[role='status']"))).toBe("");

    const table = root.querySelector("table.block-event-calendar__month")!;
    expect(text(table.querySelector("caption"))).toBe("December 2026");
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads).toHaveLength(7);
    expect(heads.map((th) => th.getAttribute("scope"))).toEqual(Array(7).fill("col"));
    expect(
      heads.map((th) => text(th.querySelector(".block-event-calendar__weekday-short"))),
    ).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(text(heads[0]!.querySelector(".block-event-calendar__weekday-long"))).toBe("Monday");
    // December 2026 from Monday: 30 November to 3 January, five weeks.
    const rows = table.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(5);
    const cells = [...table.querySelectorAll("td")];
    expect(cells).toHaveLength(35);
    expect(cells[0]!.hasAttribute("data-outside")).toBe(true);
    expect(cells[1]!.hasAttribute("data-outside")).toBe(false);
    expect(text(cells[1]!.querySelector(".block-event-calendar__day-number"))).toBe("1");
    expect(text(cells[1]!.querySelector(".block-event-calendar__day-name"))).toBe(
      "Tuesday 1 December",
    );
  });

  it("lists a day's events as named boxes, all-day first, with no buttons unless asked", async () => {
    const { el } = await render(cal());
    const cells = [...el.querySelectorAll("td")];
    const wed = cells[2]!;
    expect(names(wed)).toEqual([
      "Standup, 09:00 to 09:30",
      "Design review, 09:15 to 10:30",
      "Lunch, 12:00 to 13:00",
    ]);
    // Three is the most a cell lists; the fourth folds into "more".
    const more = wed.querySelector(".block-event-calendar__more")!;
    expect(more.tagName).toBe("BUTTON");
    expect(text(more)).toBe("1 more, Wednesday 2 December");
    expect(text(more.querySelector(".block-event-calendar__more-day"))).toBe(
      ", Wednesday 2 December",
    );

    const event = wed.querySelector(".block-event-calendar__event")!;
    expect(event.tagName).toBe("DIV");
    expect(event.getAttribute("data-color")).toBe("2");
    const body = event.querySelector(".block-event-calendar__event-body")!;
    expect(body.getAttribute("aria-hidden")).toBe("true");
    expect(text(body.querySelector(".block-event-calendar__event-title"))).toBe("Standup");
    expect(text(body.querySelector(".block-event-calendar__event-time"))).toBe("09:00");
    // The day number is text, not a button.
    expect(wed.querySelector(".block-event-calendar__day")!.tagName).toBe("SPAN");

    // The offsite runs Thursday to Friday, and says it continues on Friday.
    expect(names(cells[3]!)).toEqual([
      "Offsite, Thursday 3 December to Friday 4 December, All day",
    ]);
    expect(names(cells[4]!)[0]).toBe(
      "Offsite, Thursday 3 December to Friday 4 December, All day, Continued",
    );
    const friday = cells[4]!.querySelector(".block-event-calendar__event")!;
    expect(friday.hasAttribute("data-continues-before")).toBe(true);
    expect(friday.hasAttribute("data-all-day")).toBe(true);
    expect(
      cells[3]!.querySelector(".block-event-calendar__event")!.hasAttribute("data-continues-after"),
    ).toBe(true);
  });

  it("makes events, days and hours buttons when the page listens, and reports each", async () => {
    const onEventActivate = vi.fn();
    const onSlotActivate = vi.fn();
    const { el } = await render(
      cal({ onEventActivate, onSlotActivate, noEventsLabel: "No events" }),
    );
    const cells = [...el.querySelectorAll("td")];
    const event = cells[2]!.querySelector<HTMLButtonElement>("button.block-event-calendar__event")!;
    expect(event.type).toBe("button");
    await click(event);
    expect(onEventActivate.mock.calls).toEqual([["standup"]]);

    const day = cells[8]!.querySelector<HTMLButtonElement>("button.block-event-calendar__day")!;
    expect(text(day.querySelector(".block-event-calendar__day-name"))).toBe(
      "Tuesday 8 December, No events",
    );
    await click(day);
    expect(onSlotActivate.mock.calls).toEqual([["2026-12-08"]]);

    await pickView(el, "day");
    const slots = [...el.querySelectorAll<HTMLButtonElement>(".block-event-calendar__slot")];
    expect(slots).toHaveLength(12);
    expect(slots[0]!.getAttribute("aria-label")).toBe("Wednesday 2 December, 07:00");
    await click(slots[2]!);
    expect(onSlotActivate.mock.calls[1]).toEqual(["2026-12-02T09:00"]);
  });

  it("marks today, and offers Today only with a label for it", async () => {
    const { el, rerender } = await render(cal({ today: "2026-12-03" }));
    const cells = [...el.querySelectorAll("td")];
    expect(cells[3]!.hasAttribute("data-today")).toBe(true);
    expect(
      cells[3]!.querySelector(".block-event-calendar__day")!.getAttribute("aria-current"),
    ).toBe("date");
    expect(el.querySelectorAll("[aria-current='date']")).toHaveLength(1);
    expect(el.querySelector(".block-event-calendar__today")).toBeNull();

    await rerender(cal({ today: "2026-12-03", todayLabel: "Today" }));
    expect(text(el.querySelector(".block-event-calendar__today"))).toBe("Today");
    await rerender(cal({ todayLabel: "Today" }));
    expect(el.querySelector(".block-event-calendar__today")).toBeNull();
    expect(el.querySelectorAll("[aria-current]")).toHaveLength(0);
  });

  it("moves by the view's step, reports the date and range, and announces the new range", async () => {
    const onDateChange = vi.fn();
    const onRangeChange = vi.fn();
    const { el } = await render(
      cal({ today: "2027-01-20", todayLabel: "Today", onDateChange, onRangeChange }),
    );
    // Once on mount.
    expect(onRangeChange.mock.calls).toEqual([
      [{ start: "2026-11-30", end: "2027-01-03", view: "month", date: "2026-12-02" }],
    ]);
    const status = el.querySelector("[role='status']")!;
    expect(text(status)).toBe("");

    await click(button(el, ".block-event-calendar__next"));
    expect(onDateChange.mock.calls).toEqual([["2027-01-02"]]);
    expect(text(el.querySelector(".block-event-calendar__range"))).toBe("January 2027");
    expect(text(status)).toBe("January 2027");
    expect(onRangeChange).toHaveBeenCalledTimes(2);
    expect(onRangeChange.mock.calls[1]![0]).toMatchObject({ view: "month", date: "2027-01-02" });

    await click(button(el, ".block-event-calendar__previous"));
    await click(button(el, ".block-event-calendar__previous"));
    expect(text(el.querySelector(".block-event-calendar__range"))).toBe("November 2026");

    await click(button(el, ".block-event-calendar__today"));
    expect(onDateChange.mock.calls.at(-1)).toEqual(["2027-01-20"]);
    expect(text(el.querySelector(".block-event-calendar__range"))).toBe("January 2027");
    // Today again changes nothing, and reports nothing.
    const calls = onDateChange.mock.calls.length;
    await click(button(el, ".block-event-calendar__today"));
    expect(onDateChange).toHaveBeenCalledTimes(calls);
  });

  it("names the step buttons, and draws them as ghost icon buttons", async () => {
    const { el } = await render(cal({ previousLabel: "Previous month", nextLabel: "Next month" }));
    const previous = button(el, ".block-event-calendar__previous");
    expect(previous.getAttribute("aria-label")).toBe("Previous month");
    expect(previous.className).toContain("btn--ghost");
    expect(button(el, ".block-event-calendar__next").getAttribute("aria-label")).toBe("Next month");
  });

  it("switches the view from a named control, and follows the page's view when it holds it", async () => {
    const onViewChange = vi.fn();
    const { el, rerender } = await render(cal({ onViewChange }));
    const group = el.querySelector(".block-event-calendar__views > .segmented")!;
    expect(group.getAttribute("aria-label")).toBe("View");
    expect([...group.querySelectorAll(".segmented__item-text")].map(text)).toEqual([
      "Month",
      "Week",
      "Day",
      "Agenda",
    ]);
    await pickView(el, "week");
    expect(onViewChange.mock.calls).toEqual([["week"]]);
    expect(el.firstElementChild!.className).toContain("block-event-calendar--week");
    expect(text(el.querySelector(".block-event-calendar__range"))).toBe(
      "Monday 30 November to Sunday 6 December",
    );

    await rerender(cal({ view: "agenda", onViewChange }));
    expect(el.firstElementChild!.className).toContain("block-event-calendar--agenda");
    await pickView(el, "day");
    expect(onViewChange.mock.calls.at(-1)).toEqual(["day"]);
    // Controlled: it stays until the page moves it.
    expect(el.firstElementChild!.className).toContain("block-event-calendar--agenda");
  });

  it("offers only the views given, with no switch for one, and falls back to the first", async () => {
    const { el, rerender } = await render(
      cal({ views: ["week", "agenda"], defaultView: "month", viewLabel: "Show" }),
    );
    expect(el.firstElementChild!.className).toContain("block-event-calendar--week");
    const group = el.querySelector(".block-event-calendar__views > .segmented")!;
    expect(group.getAttribute("aria-label")).toBe("Show");
    expect([...group.querySelectorAll(".segmented__item-text")].map(text)).toEqual([
      "Week",
      "Agenda",
    ]);
    await rerender(cal({ views: ["agenda"] }));
    expect(el.querySelector(".block-event-calendar__views")).toBeNull();
    expect(el.firstElementChild!.className).toContain("block-event-calendar--agenda");
  });

  it("opens a day's more in the day view, and moves focus to the range", async () => {
    const onViewChange = vi.fn();
    const onDateChange = vi.fn();
    const { el } = await render(cal({ onViewChange, onDateChange, defaultDate: "2026-12-20" }));
    const more = el.querySelectorAll<HTMLButtonElement>(".block-event-calendar__more")[0]!;
    more.focus();
    await click(more);
    expect(onViewChange.mock.calls).toEqual([["day"]]);
    expect(onDateChange.mock.calls).toEqual([["2026-12-02"]]);
    expect(el.firstElementChild!.className).toContain("block-event-calendar--day");
    const range = el.querySelector(".block-event-calendar__range")!;
    expect(text(range)).toBe("Wednesday 2 December");
    expect(document.activeElement).toBe(range);
  });

  it("opens a day's more in the day view when it is given no views, as the switch offers all four", async () => {
    const onViewChange = vi.fn();
    const { el } = await render(cal({ onViewChange, views: [] }));
    await click(el.querySelector<HTMLButtonElement>(".block-event-calendar__more")!);
    expect(onViewChange.mock.calls).toEqual([["day"]]);
    expect(el.firstElementChild!.className).toContain("block-event-calendar--day");
  });

  it("leaves focus alone on a later move when a day's more moved nothing", async () => {
    // No day view, and the more is on the day the month is anchored on.
    const { el } = await render(cal({ views: ["month", "agenda"] }));
    const more = el.querySelector<HTMLButtonElement>(".block-event-calendar__more")!;
    more.focus();
    await click(more);
    expect(document.activeElement).toBe(more);
    const next = el.querySelector<HTMLButtonElement>(".block-event-calendar__next")!;
    next.focus();
    await click(next);
    expect(document.activeElement).toBe(next);
  });

  it("hands a day's more to the page when it listens, changing nothing itself", async () => {
    const onMoreActivate = vi.fn();
    const { el } = await render(cal({ onMoreActivate, maxEventsPerDay: 2, moreLabel: "+{count}" }));
    const more = el.querySelector<HTMLButtonElement>(".block-event-calendar__more")!;
    expect(text(more)).toBe("+2, Wednesday 2 December");
    await click(more);
    expect(onMoreActivate.mock.calls).toEqual([["2026-12-02"]]);
    expect(el.firstElementChild!.className).toContain("block-event-calendar--month");
  });

  it("lays the week out as named day groups, events placed by custom properties in time order", async () => {
    const { el } = await render(cal({ defaultView: "week", today: "2026-12-02", now: "10:30" }));
    const grid = el.querySelector<HTMLElement>(".block-event-calendar__grid")!;
    expect(grid.style.getPropertyValue("--block-calendar-days")).toBe("7");
    expect(grid.style.getPropertyValue("--block-calendar-hours")).toBe("12");
    const head = el.querySelector(".block-event-calendar__columns-head")!;
    expect(head.getAttribute("aria-hidden")).toBe("true");
    expect(head.querySelectorAll(".block-event-calendar__column-head")).toHaveLength(7);
    expect(head.querySelector("[data-today]")!.textContent).toBe("Wed2");
    const hours = [...el.querySelectorAll(".block-event-calendar__hour")].map(text);
    expect(hours[0]).toBe("07:00");
    expect(hours).toHaveLength(12);

    const columns = [...el.querySelectorAll(".block-event-calendar__day-column")];
    expect(columns).toHaveLength(7);
    expect(columns.map((c) => c.getAttribute("role"))).toEqual(Array(7).fill("group"));
    const wed = columns[2]!;
    expect(wed.getAttribute("aria-label")).toBe("Wednesday 2 December");
    expect(wed.getAttribute("aria-current")).toBe("date");
    const items = [...wed.querySelectorAll<HTMLElement>("ol.block-event-calendar__timed > li")];
    expect(items.map((li) => text(li.querySelector(".block-event-calendar__event-title")))).toEqual(
      ["Standup", "Design review", "Lunch", "Retro"],
    );
    const vars = (li: HTMLElement) =>
      ["--event-start", "--event-end", "--event-lane", "--event-lanes"].map((v) =>
        li.style.getPropertyValue(v),
      );
    expect(vars(items[0]!)).toEqual(["2", "2.5", "0", "2"]);
    expect(vars(items[1]!)).toEqual(["2.25", "3.5", "1", "2"]);
    expect(vars(items[2]!)).toEqual(["5", "6", "0", "1"]);
    expect(text(items[1]!.querySelector(".block-event-calendar__event-time"))).toBe(
      "09:15 – 10:30",
    );
    expect(text(items[1]!.querySelector(".block-event-calendar__event-description"))).toBe(
      "Room 2",
    );
    const now = wed.querySelector<HTMLElement>(".block-event-calendar__now")!;
    expect(now.getAttribute("aria-hidden")).toBe("true");
    expect(now.style.getPropertyValue("--block-calendar-now")).toBe("3.5");
    expect(el.querySelectorAll(".block-event-calendar__now")).toHaveLength(1);

    // Friday's early call starts before 07:00: clipped at the top, its real time in its name.
    const early = columns[4]!.querySelector<HTMLElement>(".block-event-calendar__timed-item")!;
    expect(early.hasAttribute("data-clipped-start")).toBe(true);
    expect(early.hasAttribute("data-clipped-end")).toBe(false);
    expect(names(early)).toEqual(["Early call, 06:00 to 07:30"]);
  });

  it("puts all-day events in a row above, and leaves it out when there are none", async () => {
    const { el, rerender } = await render(cal({ defaultView: "week" }));
    const row = el.querySelector(".block-event-calendar__all-day")!;
    expect(text(row.querySelector(".block-event-calendar__all-day-label"))).toBe("All day");
    const days = [...row.querySelectorAll(".block-event-calendar__all-day-day")];
    expect(days).toHaveLength(7);
    expect(days[3]!.querySelector("ul")!.getAttribute("aria-label")).toBe("Thursday 3 December");
    expect(names(days[3]!)).toEqual(["Offsite, Thursday 3 December to Friday 4 December, All day"]);
    expect(days[0]!.querySelector("ul")).toBeNull();
    // A column's timed list never holds an all-day event.
    expect(names(el.querySelectorAll(".block-event-calendar__day-column")[3]!)).toEqual([]);

    await rerender(cal({ defaultView: "week", defaultDate: "2026-12-09" }));
    // The calendar holds its own date: the rerender's default is ignored.
    expect(el.querySelector(".block-event-calendar__all-day")).not.toBeNull();
    await rerender(cal({ defaultView: "week", date: "2026-12-09" }));
    expect(el.querySelector(".block-event-calendar__all-day")).toBeNull();
  });

  it("says an empty day has no events, and shows the agenda's days that have them", async () => {
    const { el, rerender } = await render(
      cal({ defaultView: "day", date: "2026-12-07", noEventsLabel: "No events" }),
    );
    const column = el.querySelector(".block-event-calendar__day-column")!;
    expect(column.querySelector("ol")).toBeNull();
    expect(text(column.querySelector(".block-event-calendar__none"))).toBe("No events");

    await rerender(
      cal({ view: "agenda", date: "2026-12-07", noEventsLabel: "No events", today: "2026-12-03" }),
    );
    const days = [...el.querySelectorAll("ol.block-event-calendar__agenda > li")];
    expect(days.map((d) => text(d.querySelector(".block-event-calendar__agenda-date")))).toEqual([
      "Wednesday 2 December",
      "Thursday 3 December",
      "Friday 4 December",
    ]);
    const heading = days[1]!.querySelector(".block-event-calendar__agenda-date")!;
    expect(heading.tagName).toBe("H3");
    expect(heading.getAttribute("aria-current")).toBe("date");
    expect(days[1]!.hasAttribute("data-today")).toBe(true);
    expect([...days[1]!.querySelectorAll(".block-event-calendar__event-time")].map(text)).toEqual([
      "All day",
    ]);
    expect([...days[0]!.querySelectorAll(".block-event-calendar__event-time")].map(text)).toEqual([
      "09:00 – 09:30",
      "09:15 – 10:30",
      "12:00 – 13:00",
      "16:00 – 17:00",
    ]);

    await rerender(cal({ view: "agenda", date: "2027-03-01", noEventsLabel: "No events" }));
    expect(el.querySelector("ol.block-event-calendar__agenda")).toBeNull();
    expect(text(el.querySelector(".block-event-calendar__agenda-empty"))).toBe("No events");
    await rerender(cal({ view: "agenda", date: "2027-03-01" }));
    expect(el.querySelector(".block-event-calendar__body")!.children).toHaveLength(0);
  });

  it("draws the page's extra content inside each event, hidden from the name", async () => {
    const { el } = await render(
      cal({
        defaultView: "agenda",
        eventContent: (event) => (event.color ? <b>{`Slot ${event.color}`}</b> : null),
      }),
    );
    const extras = [...el.querySelectorAll(".block-event-calendar__event-extra")];
    expect(extras.map(text)).toEqual(["Slot 2", "Slot 5", "Slot 5"]);
    expect(extras[0]!.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("takes its own words for every name", async () => {
    const { el } = await render(
      cal({
        defaultView: "week",
        eventLabel: "{title} ({start}–{end})",
        allDayLabel: "Ganztägig",
        continuedLabel: "Fortsetzung",
        weekStartsOn: 0,
        dayStartHour: 8,
        dayEndHour: 18,
      }),
    );
    expect(text(el.querySelector(".block-event-calendar__range"))).toBe(
      "Sunday 29 November to Saturday 5 December",
    );
    expect(el.querySelectorAll(".block-event-calendar__hour")).toHaveLength(10);
    expect(names(el.querySelectorAll(".block-event-calendar__day-column")[3]!)[0]).toBe(
      "Standup (09:00–09:30)",
    );
    expect(names(el.querySelector(".block-event-calendar__all-day")!)).toEqual([
      "Offsite (Thursday 3 December–Friday 4 December), Ganztägig",
      "Offsite (Thursday 3 December–Friday 4 December), Ganztägig, Fortsetzung",
    ]);
  });

  it("forwards its ref, takes render and actions, and keeps the caller's class and attributes", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      cal({
        ref,
        render: <div />,
        className: "theirs",
        headingLevel: 3,
        "data-testid": "calendar",
        actions: <button type="button">New event</button>,
      } as Partial<EventCalendarProps>),
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("calendar");
    expect(root.querySelector(".block-event-calendar__title")!.tagName).toBe("H3");
    expect(text(root.querySelector(".block-event-calendar__actions"))).toBe("New event");
  });

  it("takes a name of its own in place of the title's", async () => {
    const { el } = await render(cal({ "aria-label": "Rota" } as Partial<EventCalendarProps>));
    const root = el.firstElementChild!;
    expect(root.getAttribute("aria-label")).toBe("Rota");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("is the same markup in either direction, but for the library controls' own dir", () => {
    const plain = cal({ views: ["month"] });
    const ltr = renderToStaticMarkup(plain);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{plain}</DirectionProvider>);
    expect(rtl).toBe(ltr);
    expect(ltr).not.toContain("dir=");
    const switched = renderToStaticMarkup(<DirectionProvider dir="rtl">{cal()}</DirectionProvider>);
    expect(switched).toContain('dir="rtl"');
  });

  it("hydrates its server markup without a mismatch, in every view", async () => {
    for (const view of ["month", "week", "day", "agenda"] as const) {
      const el = await hydrates(
        cal({
          defaultView: view,
          today: "2026-12-02",
          now: "10:00",
          todayLabel: "Today",
          noEventsLabel: "No events",
          onEventActivate: () => {},
          onSlotActivate: () => {},
          actions: <button type="button">New event</button>,
          eventContent: () => <i>extra</i>,
        }),
        view,
      );
      expect(el.firstElementChild!.className).toContain(`block-event-calendar--${view}`);
      await act(async () => unmount!());
      unmount = undefined;
      el.remove();
    }
  });
});
