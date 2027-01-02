import {
  Component,
  LOCALE_ID,
  ViewChild,
  provideZonelessChangeDetection,
  signal,
  type Type,
} from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioCalendar } from "./calendar.js";
import { UioCalendarGrid } from "./calendar-grid.js";
import { UioDateInput } from "../date-input/date-input.js";
import { UioDateRangeInput } from "../date-range-input/date-range-input.js";

/**
 * The language Calendar writes in (#396): the `locale` input, else the app's
 * `LOCALE_ID` (en-US unless the app provides one). Never the reader's own,
 * which a server cannot know, so a page rendered on an English server hydrates
 * in a German browser.
 *
 * The grid is driven directly where an input is needed: JIT never registers
 * initializer-based inputs (see `part.spec.ts`), so a `[locale]` bound from
 * Calendar's template never arrives here. The parity harness covers that, on
 * the built package. What the fixtures here show is the grid's own resolution,
 * which every one of them reaches.
 */

@Component({
  standalone: true,
  imports: [UioCalendarGrid],
  template: `<div uioCalendarGrid></div>`,
})
class GridHost {
  @ViewChild(UioCalendarGrid, { static: true }) grid!: UioCalendarGrid;
}

@Component({
  standalone: true,
  imports: [UioCalendar],
  template: `<div uioCalendar></div>`,
})
class CalendarHost {}

@Component({
  standalone: true,
  imports: [UioDateInput],
  template: `<div uioDateInput></div>`,
})
class DateInputHost {}

@Component({
  standalone: true,
  imports: [UioDateRangeInput],
  template: `<div uioDateRangeInput></div>`,
})
class DateRangeInputHost {}

/** Replace a component's inputs with writable signals, before its first render. */
function setInputs(instance: object, props: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(props)) {
    (instance as Record<string, unknown>)[key] = signal(value);
  }
}

// The reader's language, as a browser would answer for a date formatted with
// no locale. Calendar should never ask.
const toLocaleDateString = Date.prototype.toLocaleDateString;
beforeEach(() => {
  vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(function (
    this: Date,
    locales?: Intl.LocalesArgument,
    options?: Intl.DateTimeFormatOptions,
  ) {
    return toLocaleDateString.call(this, locales ?? "ja-JP", options);
  });
  // The date fields build their popover on a fine pointer; jsdom has no matchMedia.
  (globalThis as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  });
});

let live: ComponentFixture<unknown>[] = [];
afterEach(() => {
  for (const fixture of live) fixture.destroy();
  live = [];
  TestBed.resetTestingModule();
  delete (globalThis as unknown as { matchMedia?: unknown }).matchMedia;
  vi.restoreAllMocks();
});

function setup(localeId?: string): void {
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      ...(localeId ? [{ provide: LOCALE_ID, useValue: localeId }] : []),
    ],
  });
}

function create<T>(type: Type<T>, before?: (instance: T) => void) {
  const fixture = TestBed.createComponent(type);
  live.push(fixture as ComponentFixture<unknown>);
  before?.(fixture.componentInstance);
  fixture.detectChanges();
  // The date fields' popover content lives in the CDK's overlay container.
  const root = document.body;
  const text = (selector: string) =>
    [...root.querySelectorAll(selector)].map((el) => el.textContent!.trim());
  return {
    monthNames: () => text(".calendar__month-name"),
    weekdays: () => text(".calendar__month:first-child .calendar__weekday"),
    gridLabels: () =>
      [...root.querySelectorAll(".calendar__grid")].map((el) => el.getAttribute("aria-label")),
    dayLabels: () =>
      [...root.querySelectorAll(".calendar__day")].map((el) => el.getAttribute("aria-label")),
    yearLabels: () => text(".calendar__label .select-field__label--hidden"),
  };
}

/** The grids open on today, which a spec cannot move: see the note above. */
const today = new Date();
const monthIn = (locale: string) =>
  new Intl.DateTimeFormat(locale, { month: "long", calendar: "gregory" }).format(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
const monthYearIn = (locale: string) =>
  new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", calendar: "gregory" }).format(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );

describe("UioCalendarGrid locale", () => {
  it("writes in the app's LOCALE_ID", () => {
    setup("de-DE");
    const grid = create(GridHost);
    expect(grid.monthNames()).toEqual([monthIn("de-DE")]);
    expect(grid.weekdays()).toEqual(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]);
    expect(grid.gridLabels()).toEqual([monthYearIn("de-DE")]);
    expect(grid.yearLabels()).toEqual([`Year, ${monthIn("de-DE")}`]);
    const first = new Intl.DateTimeFormat("de-DE", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(today.getFullYear(), today.getMonth(), 1));
    expect(grid.dayLabels()).toContain(first);
  });

  it("writes in en-US when the app provides no LOCALE_ID, whatever the reader's language", () => {
    setup();
    const grid = create(GridHost);
    expect(grid.monthNames()).toEqual([monthIn("en-US")]);
    expect(grid.weekdays()).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(grid.gridLabels()).toEqual([monthYearIn("en-US")]);
  });

  it("lets the locale input win over LOCALE_ID", () => {
    setup("de-DE");
    const grid = create(GridHost, (host) => setInputs(host.grid, { locale: "fr-FR" }));
    expect(grid.monthNames()).toEqual([monthIn("fr-FR")]);
    expect(grid.gridLabels()).toEqual([monthYearIn("fr-FR")]);
  });

  it("names Gregorian months in Persian (#399)", () => {
    setup("fa-IR");
    const grid = create(GridHost);
    expect(grid.monthNames()).toEqual([monthIn("fa-IR")]);
    expect(grid.gridLabels()).toEqual([monthYearIn("fa-IR")]);
  });

  it("gives seven different weekday headings in Arabic (#395)", () => {
    setup("ar");
    const grid = create(GridHost);
    expect(grid.weekdays()).toEqual(["ح", "ن", "ث", "ر", "خ", "ج", "س"]);
  });
});

describe("the date components' locale", () => {
  it("Calendar writes in the app's LOCALE_ID", () => {
    setup("de-DE");
    expect(create(CalendarHost).monthNames()).toEqual([monthIn("de-DE")]);
  });

  it("Calendar writes in en-US without one", () => {
    setup();
    expect(create(CalendarHost).monthNames()).toEqual([monthIn("en-US")]);
  });

  it("DateInput writes its calendar in the app's LOCALE_ID", () => {
    setup("de-DE");
    expect(create(DateInputHost).monthNames()).toEqual([monthIn("de-DE")]);
  });

  it("DateRangeInput writes its calendar in the app's LOCALE_ID", () => {
    setup("de-DE");
    // One month, not two: `[numMonths]="2"` is an input binding too.
    expect(create(DateRangeInputHost).monthNames()).toEqual([monthIn("de-DE")]);
  });
});
