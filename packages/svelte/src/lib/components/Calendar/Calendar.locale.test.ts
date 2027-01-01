import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { tick, type Component } from "svelte";
import Fixture from "./Locale.fixture.svelte";
import Calendar from "./Calendar.svelte";
import DateInput from "../DateInput/DateInput.svelte";
import DateRangeInput from "../DateRangeInput/DateRangeInput.svelte";

/**
 * The language Calendar writes in (#396): the nearest LocaleProvider's, en-US
 * without one, and a `locale` prop over both. Never the reader's own, which a
 * server cannot know, so a page rendered on an English server hydrates in a
 * German browser.
 */
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

// The reader's language, as a browser would answer for a date formatted with
// no locale. Calendar should never ask.
const toLocaleDateString = Date.prototype.toLocaleDateString;
beforeEach(() => {
  // No icon set is registered in a unit test, so the nav buttons say so.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(function (
    this: Date,
    locales?: Intl.LocalesArgument,
    options?: Intl.DateTimeFormatOptions,
  ) {
    return toLocaleDateString.call(this, locales ?? "ja-JP", options);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function mount(component: Component<any>, props: Record<string, unknown>, provided?: string) {
  render(Fixture, { props: { component, props, provided } });
  // The date fields' popover content reaches the body through a portal.
  await tick();
  await tick();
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

const MARCH = "2026-03-14";

describe("Calendar locale", () => {
  it("writes in the LocaleProvider's language", async () => {
    const cal = await mount(Calendar, { defaultValue: MARCH }, "de-DE");
    expect(cal.monthNames()).toEqual(["März"]);
    expect(cal.weekdays()).toEqual(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]);
    expect(cal.gridLabels()).toEqual(["März 2026"]);
    expect(cal.dayLabels()).toContain("Samstag, 14. März 2026");
    expect(cal.yearLabels()).toEqual(["Year, März"]);
  });

  it("writes in en-US without a provider, whatever the reader's language", async () => {
    const cal = await mount(Calendar, { defaultValue: MARCH });
    expect(cal.monthNames()).toEqual(["March"]);
    expect(cal.weekdays()).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(cal.gridLabels()).toEqual(["March 2026"]);
    expect(cal.dayLabels()).toContain("Saturday, March 14, 2026");
  });

  it("lets the locale prop win over the provider", async () => {
    const cal = await mount(Calendar, { defaultValue: MARCH, locale: "fr-FR" }, "de-DE");
    expect(cal.monthNames()).toEqual(["mars"]);
    expect(cal.gridLabels()).toEqual(["mars 2026"]);
  });

  it("names Gregorian months in Persian (#399)", async () => {
    const cal = await mount(Calendar, { defaultValue: MARCH, locale: "fa-IR" });
    expect(cal.monthNames()).toEqual(["مارس"]);
    expect(cal.gridLabels()).toEqual(["مارس ۲۰۲۶"]);
    expect(cal.dayLabels()).toContain("شنبه ۱۴ مارس ۲۰۲۶");
  });

  it("gives seven different weekday headings in Arabic (#395)", async () => {
    const cal = await mount(Calendar, { defaultValue: MARCH, locale: "ar" });
    expect(cal.weekdays()).toEqual(["ح", "ن", "ث", "ر", "خ", "ج", "س"]);
  });
});

describe("DateInput locale", () => {
  it("writes its calendar in the LocaleProvider's language", async () => {
    const field = await mount(DateInput, { label: "Date", defaultValue: MARCH }, "de-DE");
    expect(field.monthNames()).toEqual(["März"]);
  });

  it("writes in en-US without a provider", async () => {
    const field = await mount(DateInput, { label: "Date", defaultValue: MARCH });
    expect(field.monthNames()).toEqual(["March"]);
  });

  it("lets the locale prop win over the provider", async () => {
    const field = await mount(
      DateInput,
      { label: "Date", defaultValue: MARCH, locale: "fr-FR" },
      "de-DE",
    );
    expect(field.monthNames()).toEqual(["mars"]);
    // The prop is the calendar's, not the native input's.
    expect(document.querySelector("input[locale]")).toBeNull();
  });
});

describe("DateRangeInput locale", () => {
  const value = { start: MARCH, end: "2026-03-20" };

  it("writes its calendar in the LocaleProvider's language", async () => {
    const field = await mount(DateRangeInput, { label: "Dates", defaultValue: value }, "de-DE");
    expect(field.monthNames()).toEqual(["März", "April"]);
  });

  it("writes in en-US without a provider", async () => {
    const field = await mount(DateRangeInput, { label: "Dates", defaultValue: value });
    expect(field.monthNames()).toEqual(["March", "April"]);
  });

  it("lets the locale prop win over the provider", async () => {
    const field = await mount(
      DateRangeInput,
      { label: "Dates", defaultValue: value, locale: "fr-FR" },
      "de-DE",
    );
    expect(field.monthNames()).toEqual(["mars", "avril"]);
  });
});
