/**
 * EventCalendar in jsdom, from the built package, for the reason
 * blocks.spec.ts gives.
 *
 * The parity cases compare its markup with React's element for element; these
 * cover what they don't: defaults and every input, the slots coming and
 * going, the view and the date it keeps or holds for the caller, its outputs,
 * focus after a day's "more", the live region, how a caller names it, and what
 * it renders before mount, which is what a server sends and hydration starts
 * from.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerIconSet } from "@ui-organized/angular";
import { blockEventCalendarStyles, type BlockCalendarRange } from "@ui-organized/blocks-core";
import {
  UioEventCalendar,
  UioEventCalendarActions,
  UioEventCalendarEventContent,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { "chevron-left": GLYPH, "chevron-right": GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

// Plain formatters, no `Date`: the block formats nothing itself.
const F = {
  title: (range: BlockCalendarRange) => `${range.view} ${range.start}..${range.end}`,
  weekday: (date: string, style: "short" | "long") => `${style}:${date}`,
  day: (date: string) => `day ${date}`,
  time: (time: string) => `t${time}`,
};

const EVENTS = [
  { id: "plan", title: "Planning", start: "2026-12-02T09:30", end: "2026-12-02T11:00", color: 1 },
  { id: "launch", title: "Launch", start: "2026-12-01", end: "2026-12-01", allDay: true },
  { id: "review", title: "Review", start: "2026-12-02T10:00", end: "2026-12-02T11:30" },
  { id: "lunch", title: "Lunch", start: "2026-12-02T12:30", end: "2026-12-02T13:30" },
  { id: "late", title: "Late", start: "2026-12-02T15:00", end: "2026-12-02T16:00" },
];

const LABELS = { month: "Month", week: "Week", day: "Day", agenda: "Agenda" };

const BASE = `uioEventCalendar title="Calendar" [events]="events" [viewLabels]="labels"
  previousLabel="Previous" nextLabel="Next" [formatTitle]="f.title"
  [formatWeekday]="f.weekday" [formatDay]="f.day" [formatTime]="f.time"`;

async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({
    standalone: true,
    imports: [UioEventCalendar, UioEventCalendarActions, UioEventCalendarEventContent],
    template,
  })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
    readonly events = EVENTS;
    readonly labels = LABELS;
    readonly f = F;
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    log: fixture.componentInstance.log,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
const expectHasClasses = (el: Element, classes: string) =>
  expect([...el.classList]).toEqual(expect.arrayContaining(classSet(classes)));
/** A view's segment in the switch. */
const segment = (view: string) =>
  document.querySelector<HTMLElement>(`[data-part="item"][id$=":radio:${view}"]`)!;

describe("EventCalendar", () => {
  it("defaults to a month section named by its h2, with an empty live region", async () => {
    const { el, all } = await render(`<section ${BASE} defaultDate="2026-12-02"></section>`);
    const host = el("section");
    expectHasClasses(host, blockEventCalendarStyles({ view: "month" }));
    const title = el("h2.block-event-calendar__title");
    expect(host.getAttribute("aria-labelledby")).toBe(title.id);
    expect(host.hasAttribute("title")).toBe(false);
    expect(text(el(".block-event-calendar__range"))).toBe("month 2026-11-30..2027-01-03");
    expect(el(".block-event-calendar__range").getAttribute("tabindex")).toBe("-1");
    expect(text(el(".block-event-calendar__status"))).toBe("");
    expect(el(".block-event-calendar__status").getAttribute("role")).toBe("status");
    expect(all("tbody tr")).toHaveLength(5);
    expect(text(el("thead th .block-event-calendar__weekday-long"))).toBe("long:2026-11-30");
    // Default: three events a day, then "more" naming the day.
    expect(text(el(".block-event-calendar__more"))).toBe("1 more, day 2026-12-02");
    expect(el(".block-event-calendar__today")).toBeNull();
    expect(el(".block-event-calendar__actions")).toBeNull();
    // Without `activatable` events are boxes, without `slotsActivatable` days are text.
    expect(el(".block-event-calendar__event").tagName).toBe("DIV");
    expect(el(".block-event-calendar__day").tagName).toBe("SPAN");
    expect(all(".segmented__item")).toHaveLength(4);
    expect(el("[uioSegmentedControl]").getAttribute("aria-label")).toBe("View");
  });

  it("names its events and days through the caller's formatters and labels", async () => {
    const { el, all } = await render(
      `<section ${BASE} defaultDate="2026-12-02" allDayLabel="All day" noEventsLabel="Free"
        eventLabel="{title}: {start}-{end}" moreLabel="+{count}" [maxEventsPerDay]="1"
        viewLabel="Show as"></section>`,
    );
    const names = all(".block-event-calendar__event-name").map(text);
    expect(names).toContain("Launch, All day");
    expect(names).toContain("Planning: t09:30-t11:00");
    expect(text(el(".block-event-calendar__more"))).toBe("+3, day 2026-12-02");
    expect(text(el(".block-event-calendar__day-name"))).toBe("day 2026-11-30, Free");
    expect(el("[uioSegmentedControl]").getAttribute("aria-label")).toBe("Show as");
  });

  it("marks today, shows the Today button, and starts the week where asked", async () => {
    const { el } = await render(
      `<section ${BASE} defaultDate="2026-12-02" today="2026-12-02T08:00" todayLabel="Today"
        [weekStartsOn]="0" [headingLevel]="4"></section>`,
    );
    expect(el("td[data-today] .block-event-calendar__day").getAttribute("aria-current")).toBe(
      "date",
    );
    expect(text(el(".block-event-calendar__today"))).toBe("Today");
    expect(text(el("thead th .block-event-calendar__weekday-long"))).toBe("long:2026-11-29");
    expect(el("h4.block-event-calendar__title")).not.toBeNull();
  });

  it("draws the week and day views with hours, lanes and the now line", async () => {
    const { el, all } = await render(
      `<section ${BASE} defaultView="week" defaultDate="2026-12-02" today="2026-12-02" now="10:30"
        [dayStartHour]="8" [dayEndHour]="12" slotsActivatable></section>`,
    );
    expectHasClasses(el("section"), "block-event-calendar--week");
    const grid = el(".block-event-calendar__grid");
    expect(grid.style.getPropertyValue("--block-calendar-days")).toBe("7");
    expect(grid.style.getPropertyValue("--block-calendar-hours")).toBe("4");
    expect(all(".block-event-calendar__hour").map(text)).toEqual([
      "t08:00",
      "t09:00",
      "t10:00",
      "t11:00",
    ]);
    expect(el(".block-event-calendar__all-day")).not.toBeNull();
    const today = el(".block-event-calendar__day-column[data-today]");
    expect(today.getAttribute("aria-current")).toBe("date");
    expect(today.querySelector(".block-event-calendar__now")).not.toBeNull();
    const items = [...today.querySelectorAll<HTMLElement>(".block-event-calendar__timed-item")];
    expect(items.map((i) => i.style.getPropertyValue("--event-lanes"))).toEqual([
      "2",
      "2",
      "2",
      "2",
    ]);
    expect(items.map((i) => i.style.getPropertyValue("--event-lane"))).toEqual([
      "0",
      "1",
      "0",
      "1",
    ]);
    expect(items[2]!.hasAttribute("data-clipped-end")).toBe(true);
    expect(today.querySelectorAll(".block-event-calendar__slot")).toHaveLength(4);
    expect(today.querySelector(".block-event-calendar__slot")!.getAttribute("aria-label")).toBe(
      "day 2026-12-02, t08:00",
    );
  });

  it("draws an agenda of the days with events, and its empty states", async () => {
    const { el, all, set } = await render(
      `<section ${BASE} [events]="v.events()" defaultView="agenda" defaultDate="2026-12-02"
        today="2026-12-02" [noEventsLabel]="v.none()"></section>`,
      { events: EVENTS, none: undefined },
    );
    expect(all(".block-event-calendar__agenda-day")).toHaveLength(2);
    const date = el("li[data-today] h3.block-event-calendar__agenda-date");
    expect(date.getAttribute("aria-current")).toBe("date");
    await set("events", []);
    expect(el(".block-event-calendar__agenda")).toBeNull();
    expect(el(".block-event-calendar__agenda-empty")).toBeNull();
    await set("none", "Nothing");
    expect(text(el(".block-event-calendar__agenda-empty"))).toBe("Nothing");
  });

  it("offers only the views given, showing the first when the default isn't one", async () => {
    const { el, all, set } = await render(
      `<section ${BASE} defaultDate="2026-12-02" [views]="v.views()"></section>`,
      { views: ["week", "day"] },
    );
    expectHasClasses(el("section"), "block-event-calendar--week");
    expect(all(".segmented__item")).toHaveLength(2);
    await set("views", ["agenda"]);
    expect(el("[uioSegmentedControl]")).toBeNull();
  });

  it("draws the actions slot and the per-event content only when given", async () => {
    const { el, all, set } = await render(
      `<section ${BASE} defaultView="agenda" defaultDate="2026-12-02">
         @if (v.on()) {
           <button uioEventCalendarActions>New</button>
         }
         @if (v.on()) {
           <ng-template uioEventCalendarEventContent let-event><b>{{ event.id }}</b></ng-template>
         }
       </section>`,
      { on: true },
    );
    expect(text(el(".block-event-calendar__actions"))).toBe("New");
    expect(all(".block-event-calendar__event-extra").map(text)).toEqual([
      "launch",
      "plan",
      "review",
      "lunch",
      "late",
    ]);
    expect(el(".block-event-calendar__event-extra").closest("[aria-hidden]")).not.toBeNull();
    await set("on", false);
    expect(el(".block-event-calendar__actions")).toBeNull();
    expect(el(".block-event-calendar__event-extra")).toBeNull();
  });

  it("moves by Previous, Next and Today, reporting each move and saying the new range", async () => {
    const { el, log, click } = await render(
      `<section ${BASE} defaultDate="2026-12-02" today="2026-12-02" todayLabel="Today"
        (dateChange)="log.push(['date', $event])"
        (rangeChange)="log.push(['range', $event.start])"></section>`,
    );
    // Once on mount.
    expect(log).toEqual([["range", "2026-11-30"]]);
    await click(el(".block-event-calendar__next"));
    expect(log.slice(1)).toEqual([
      ["date", "2027-01-02"],
      ["range", "2026-12-28"],
    ]);
    expect(text(el(".block-event-calendar__status"))).toBe("month 2026-12-28..2027-01-31");
    await click(el(".block-event-calendar__previous"));
    await click(el(".block-event-calendar__today"));
    expect(text(el(".block-event-calendar__range"))).toBe("month 2026-11-30..2027-01-03");
    // Today when already on today says nothing.
    const before = log.length;
    await click(el(".block-event-calendar__today"));
    expect(log.length).toBe(before);
  });

  it("switches views it keeps, and holds a view the caller binds", async () => {
    const { el, log, click, set } = await render(
      `<section ${BASE} defaultDate="2026-12-02" [view]="v.view()"
        (viewChange)="log.push($event)"></section>`,
      { view: undefined },
    );
    await click(segment("week"));
    expect(log).toEqual(["week"]);
    expectHasClasses(el("section"), "block-event-calendar--week");
    await set("view", "agenda");
    await click(segment("day"));
    expect(log).toEqual(["week", "day"]);
    // The caller didn't follow: still the agenda, and the switch put back.
    expectHasClasses(el("section"), "block-event-calendar--agenda");
    expect(segment("agenda").getAttribute("data-state")).toBe("checked");
  });

  it("holds a date the caller binds", async () => {
    const { el, log, click } = await render(
      `<section ${BASE} date="2026-12-16" defaultView="week"
        (dateChange)="log.push($event)"></section>`,
    );
    await click(el(".block-event-calendar__next"));
    expect(log).toEqual(["2026-12-23"]);
    expect(text(el(".block-event-calendar__range"))).toBe("week 2026-12-14..2026-12-20");
  });

  it("emits a pressed event's id and a pressed day or hour", async () => {
    const { el, log, click } = await render(
      `<section ${BASE} defaultDate="2026-12-02" activatable slotsActivatable
        (eventActivate)="log.push(['event', $event])"
        (slotActivate)="log.push(['slot', $event])"></section>`,
    );
    const event = el("button.block-event-calendar__event");
    expect(event.getAttribute("type")).toBe("button");
    await click(event);
    await click(el("button.block-event-calendar__day"));
    expect(log).toEqual([
      ["event", "launch"],
      ["slot", "2026-11-30"],
    ]);
  });

  it("opens the day from a day's more and focuses the range heading", async () => {
    const { el, log, click } = await render(
      `<section ${BASE} defaultDate="2026-12-01" [maxEventsPerDay]="1"
        (moreActivate)="log.push($event)"></section>`,
    );
    const more = el(".block-event-calendar__more");
    more.focus();
    await click(more);
    expect(log).toEqual(["2026-12-02"]);
    expectHasClasses(el("section"), "block-event-calendar--day");
    expect(text(el(".block-event-calendar__range"))).toBe("day 2026-12-02..2026-12-02");
    expect(document.activeElement).toBe(el(".block-event-calendar__range"));
  });

  it("leaves a day's more to the caller with moreOpensDay off", async () => {
    const { el, log, click } = await render(
      `<section ${BASE} defaultDate="2026-12-01" [maxEventsPerDay]="1" [moreOpensDay]="false"
        (moreActivate)="log.push($event)"></section>`,
    );
    await click(el(".block-event-calendar__more"));
    expect(log).toEqual(["2026-12-02"]);
    expectHasClasses(el("section"), "block-event-calendar--month");
  });

  it("is named by the caller's aria-label instead of its title, on any host", async () => {
    const { el } = await render(
      `<div ${BASE} defaultDate="2026-12-02" aria-label="Team calendar" class="mine"></div>`,
    );
    const host = el("div.block-event-calendar");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(host.classList).toContain("mine");
  });

  it("renders before mount what it renders after, with the live region empty", async () => {
    const { el, all } = await render(
      `<section ${BASE} defaultView="week" defaultDate="2026-12-02" today="2026-12-02"
        now="10:30"></section>`,
      {},
      { before: "mount" },
    );
    expect(text(el(".block-event-calendar__status"))).toBe("");
    expect(text(el(".block-event-calendar__range"))).toBe("week 2026-11-30..2026-12-06");
    expect(all(".block-event-calendar__day-column")).toHaveLength(7);
    expect(el(".block-event-calendar__now")).not.toBeNull();
  });
});
