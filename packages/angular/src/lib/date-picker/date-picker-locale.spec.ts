import {
  Component,
  LOCALE_ID,
  ViewChild,
  provideZonelessChangeDetection,
  signal,
  type Provider,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { UioDatePicker } from "./date-picker.js";

/**
 * Typed dates (#392, #398), the week's first day (#397) and the locale an app
 * gives with `LOCALE_ID`.
 *
 * The field read what was typed with `new Date(text)`: month first whatever the
 * locale, ISO as midnight UTC, and nothing in Arabic or Persian digits. The
 * week always started on Sunday. The other three libraries get all of this from
 * zag; the parity gate compares the four in a browser.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`.
 */
@Component({
  standalone: true,
  imports: [UioDatePicker],
  template: `<div uioDatePicker></div>`,
})
class Host {
  @ViewChild(UioDatePicker, { static: true }) picker!: UioDatePicker;
}

/** The popup is in the CDK's overlay container, which outlives a fixture. */
let live: { destroy(): void }[] = [];
afterEach(() => {
  for (const fixture of live) fixture.destroy();
  live = [];
  TestBed.resetTestingModule();
});

/** A test's pickers share one module, so `providers` counts on its first render. */
function render(props: Record<string, unknown>, providers: Provider[] = []) {
  if (live.length === 0) {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), ...providers] });
  }
  const fixture = TestBed.createComponent(Host);
  live.push(fixture);
  const instance = fixture.componentInstance.picker as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(props)) instance[key] = signal(value);
  fixture.detectChanges();
  const picker = fixture.componentInstance.picker;
  const host = fixture.nativeElement as HTMLElement;
  const input = (index = 0) =>
    host.querySelector<HTMLInputElement>(`input[data-part="input"][data-index="${index}"]`)!;
  /** Types `text` into the field and leaves it, as a person does: input, then change. */
  const type = (text: string, index = 0) => {
    const field = input(index);
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
    fixture.detectChanges();
  };
  const value = () => (picker.value as unknown as () => string[])();
  const content = () => {
    picker.show();
    fixture.detectChanges();
    return document.getElementById(picker.partId("content"))!;
  };
  const weekdays = () =>
    [...content().querySelectorAll('[data-part="table-header"]')].map((th) =>
      th.getAttribute("aria-label"),
    );
  const cells = () => [
    ...content().querySelectorAll<HTMLElement>('[data-part="table-cell-trigger"]'),
  ];
  const cell = (iso: string) =>
    content().querySelector<HTMLElement>(
      `[data-part="table-cell-trigger"][data-value="${iso}"]:not([data-outside-range])`,
    )!;
  return { input, type, value, weekdays, cells, cell };
}

describe("UioDatePicker reads a typed date in its locale (#392)", () => {
  it.each([
    ["en-US", "04/03/2026", "2026-04-03"],
    ["en-GB", "03/04/2026", "2026-04-03"],
    ["fr-FR", "03/04/2026", "2026-04-03"],
    ["de-DE", "03.04.2026", "2026-04-03"],
    // Cleared before: there is no 21st month.
    ["en-GB", "21/05/2026", "2026-05-21"],
  ])("%s: %j is %s", (locale, typed, saved) => {
    const { type, value, input } = render({ locale, value: ["2026-03-14"] });
    type(typed);
    expect(value()).toEqual([saved]);
    expect(input().value).toBe(typed);
  });

  describe("in Los Angeles", () => {
    const zone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = "America/Los_Angeles";
    });
    afterAll(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });

    it("reads 2026-04-03 as 3 April, not the evening of 2 April", () => {
      expect(new Date(2026, 3, 3).getTimezoneOffset()).toBeGreaterThan(0);
      const { type, value, input } = render({ locale: "en-US", value: ["2026-03-14"] });
      type("2026-04-03");
      expect(value()).toEqual(["2026-04-03"]);
      expect(input().value).toBe("04/03/2026");
    });
  });
});

describe("UioDatePicker reads what its field shows (#398)", () => {
  it("reads a date with the month written out", () => {
    const { type, value } = render({ locale: "en-US", value: ["2026-03-14"] });
    type("April 3, 2026");
    expect(value()).toEqual(["2026-04-03"]);
  });

  it.each([
    ["ar-EG", "٠٣\u200f/٠٤\u200f/٢٠٢٦"],
    // Gregorian in Persian digits, not the Solar Hijri ۱۴۰۵/۰۱/۱۴.
    ["fa-IR", "۲۰۲۶/۰۴/۰۳"],
  ])("shows 3 April in %s as %j, and reads it back", (locale, shown) => {
    const showing = render({ locale, value: ["2026-04-03"] });
    expect(showing.input().value).toBe(shown);

    const { type, value } = render({ locale, value: ["2026-03-14"] });
    type(shown);
    expect(value()).toEqual(["2026-04-03"]);
  });

  it("names each day by the Gregorian calendar its grid shows", () => {
    const { cell } = render({ locale: "fa-IR", value: ["2026-04-03"] });
    const label = cell("2026-04-03").getAttribute("aria-label")!;
    expect(label).toContain("آوریل");
    expect(label).toContain("۲۰۲۶");
    expect(label).not.toContain("فروردین");
  });
});

describe("UioDatePicker's unreadable text, as zag's selectParsedDate", () => {
  it("keeps the date it had and shows it again", () => {
    const { type, value, input } = render({ locale: "en-US", value: ["2026-03-14"] });
    type("not a date");
    expect(value()).toEqual(["2026-03-14"]);
    expect(input().value).toBe("03/14/2026");
  });

  it("holds a typed date inside min and max", () => {
    const { type, value } = render({
      locale: "en-US",
      value: ["2026-04-15"],
      min: "2026-04-10",
      max: "2026-04-20",
    });
    type("04/03/2026");
    expect(value()).toEqual(["2026-04-10"]);
  });

  it("puts a range typed back to front in order", () => {
    const { type, value } = render({
      locale: "en-US",
      selectionMode: "range",
      value: ["2026-04-10", "2026-04-20"],
    });
    type("04/05/2026", 1);
    expect(value()).toEqual(["2026-04-05", "2026-04-10"]);
  });

  it("tells the reader the locale's order in its placeholder", () => {
    expect(render({ locale: "de-DE" }).input().placeholder).toBe("dd.mm.yyyy");
    expect(render({ locale: "en-US" }).input().placeholder).toBe("mm/dd/yyyy");
  });
});

describe("UioDatePicker starts its week on the locale's first day (#397)", () => {
  it.each([
    ["en-US", "Sunday", "2026-03-29"],
    ["de-DE", "Montag", "2026-03-30"],
    ["en-GB", "Monday", "2026-03-30"],
    ["ar-EG", "السبت", "2026-03-28"],
    ["fa-IR", "شنبه", "2026-03-28"],
  ])("%s starts on %s", (locale, first, firstCell) => {
    const { weekdays, cells } = render({ locale, value: ["2026-04-03"] });
    expect(weekdays()[0]).toBe(first);
    expect(weekdays()).toHaveLength(7);
    expect(cells()[0]!.getAttribute("data-value")).toBe(firstCell);
  });

  it("marks the locale's weekend", () => {
    const { cell } = render({ locale: "ar-EG", value: ["2026-04-03"] });
    // Friday and Saturday in Egypt; Sunday is a working day.
    expect(cell("2026-04-03").hasAttribute("data-weekend")).toBe(true);
    expect(cell("2026-04-04").hasAttribute("data-weekend")).toBe(true);
    expect(cell("2026-04-05").hasAttribute("data-weekend")).toBe(false);
  });
});

describe("UioDatePicker without a locale", () => {
  it("formats, reads and starts its week in the app's LOCALE_ID", () => {
    const { input, type, value, weekdays } = render({ value: ["2026-04-03"] }, [
      { provide: LOCALE_ID, useValue: "de-DE" },
    ]);
    expect(input().value).toBe("03.04.2026");
    expect(input().placeholder).toBe("dd.mm.yyyy");
    type("21.05.2026");
    expect(value()).toEqual(["2026-05-21"]);
    expect(weekdays()[0]).toBe("Montag");
  });

  it("is en-US when the app gives none, whatever the browser's language", () => {
    const { input, weekdays } = render({ value: ["2026-04-03"] });
    expect(input().value).toBe("04/03/2026");
    expect(weekdays()[0]).toBe("Sunday");
  });

  it("lets its own locale win over LOCALE_ID", () => {
    const { input } = render({ locale: "en-GB", value: ["2026-04-03"] }, [
      { provide: LOCALE_ID, useValue: "de-DE" },
    ]);
    expect(input().value).toBe("03/04/2026");
  });
});
