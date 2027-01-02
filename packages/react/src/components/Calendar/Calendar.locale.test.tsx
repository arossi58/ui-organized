// @vitest-environment jsdom
/**
 * The language Calendar writes in (#396): the nearest LocaleProvider's, en-US
 * without one, and a `locale` prop over both. Never the reader's own, which a
 * server cannot know, so a page rendered on an English server hydrates in a
 * German browser. Rendered to a string, as a server does: DateInput and
 * DateRangeInput render their calendar inline there, inside the closed popover.
 */
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LocaleProvider } from "@ark-ui/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Calendar } from "./Calendar.js";
import { DateInput } from "../DateInput/index.js";
import { DateRangeInput } from "../DateRangeInput/index.js";
import { registerIconSet } from "../../icons/registry.js";

beforeAll(() => {
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
});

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
});
afterEach(() => {
  vi.restoreAllMocks();
});

function render(ui: ReactElement) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(ui);
  const text = (selector: string) =>
    [...host.querySelectorAll(selector)].map((el) => el.textContent!.trim());
  return {
    monthNames: () => text(".calendar__month-name"),
    weekdays: () => text(".calendar__month:first-child .calendar__weekday"),
    gridLabels: () =>
      [...host.querySelectorAll(".calendar__grid")].map((el) => el.getAttribute("aria-label")),
    dayLabels: () =>
      [...host.querySelectorAll(".calendar__day")].map((el) => el.getAttribute("aria-label")),
    yearLabels: () => text(".calendar__label .select-field__label--hidden"),
    html: host.innerHTML,
  };
}

const MARCH = "2026-03-14";

describe("Calendar locale", () => {
  it("writes in the LocaleProvider's language", () => {
    const cal = render(
      <LocaleProvider locale="de-DE">
        <Calendar defaultValue={MARCH} />
      </LocaleProvider>,
    );
    expect(cal.monthNames()).toEqual(["März"]);
    expect(cal.weekdays()).toEqual(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]);
    expect(cal.gridLabels()).toEqual(["März 2026"]);
    expect(cal.dayLabels()).toContain("Samstag, 14. März 2026");
    expect(cal.yearLabels()).toEqual(["Year, März"]);
  });

  it("writes in en-US without a provider, whatever the reader's language", () => {
    const cal = render(<Calendar defaultValue={MARCH} />);
    expect(cal.monthNames()).toEqual(["March"]);
    expect(cal.weekdays()).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(cal.gridLabels()).toEqual(["March 2026"]);
    expect(cal.dayLabels()).toContain("Saturday, March 14, 2026");
  });

  it("lets the locale prop win over the provider", () => {
    const cal = render(
      <LocaleProvider locale="de-DE">
        <Calendar defaultValue={MARCH} locale="fr-FR" />
      </LocaleProvider>,
    );
    expect(cal.monthNames()).toEqual(["mars"]);
    expect(cal.gridLabels()).toEqual(["mars 2026"]);
  });

  it("names Gregorian months in Persian (#399)", () => {
    const cal = render(<Calendar defaultValue={MARCH} locale="fa-IR" />);
    expect(cal.monthNames()).toEqual(["مارس"]);
    expect(cal.gridLabels()).toEqual(["مارس ۲۰۲۶"]);
    expect(cal.dayLabels()).toContain("شنبه ۱۴ مارس ۲۰۲۶");
  });

  it("gives seven different weekday headings in Arabic (#395)", () => {
    const cal = render(<Calendar defaultValue={MARCH} locale="ar" />);
    expect(cal.weekdays()).toEqual(["ح", "ن", "ث", "ر", "خ", "ج", "س"]);
  });
});

describe("DateInput locale", () => {
  it("writes its calendar in the LocaleProvider's language", () => {
    const field = render(
      <LocaleProvider locale="de-DE">
        <DateInput label="Date" defaultValue={MARCH} />
      </LocaleProvider>,
    );
    expect(field.monthNames()).toEqual(["März"]);
  });

  it("writes in en-US without a provider", () => {
    expect(render(<DateInput label="Date" defaultValue={MARCH} />).monthNames()).toEqual(["March"]);
  });

  it("lets the locale prop win over the provider", () => {
    const field = render(
      <LocaleProvider locale="de-DE">
        <DateInput label="Date" defaultValue={MARCH} locale="fr-FR" />
      </LocaleProvider>,
    );
    expect(field.monthNames()).toEqual(["mars"]);
    // The prop is the calendar's, not the native input's.
    expect(field.html).not.toContain('locale="');
  });
});

describe("DateRangeInput locale", () => {
  const value = { start: MARCH, end: "2026-03-20" };

  it("writes its calendar in the LocaleProvider's language", () => {
    const field = render(
      <LocaleProvider locale="de-DE">
        <DateRangeInput label="Dates" defaultValue={value} />
      </LocaleProvider>,
    );
    expect(field.monthNames()).toEqual(["März", "April"]);
  });

  it("writes in en-US without a provider", () => {
    expect(render(<DateRangeInput label="Dates" defaultValue={value} />).monthNames()).toEqual([
      "March",
      "April",
    ]);
  });

  it("lets the locale prop win over the provider", () => {
    const field = render(
      <LocaleProvider locale="de-DE">
        <DateRangeInput label="Dates" defaultValue={value} locale="fr-FR" />
      </LocaleProvider>,
    );
    expect(field.monthNames()).toEqual(["mars", "avril"]);
  });
});
