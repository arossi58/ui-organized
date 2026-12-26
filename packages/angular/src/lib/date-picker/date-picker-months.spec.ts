import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { YMD } from "@ui-organized/core";
import { UioDatePicker } from "./date-picker.js";
import { adjustPage, alignEnd, alignStart, followFocus, turnPage } from "./date-picker-grid.js";

/**
 * `numOfMonths` (#312) and multiple mode's field (#313).
 *
 * The page arithmetic is zag 1.49.2's, and each expectation below is what the
 * other three libraries' machine does with the same input. Inputs are replaced
 * with writable signals rather than bound: JIT never registers
 * initializer-based inputs. See `select.spec.ts`.
 */
@Component({
  standalone: true,
  imports: [UioDatePicker],
  template: `<div uioDatePicker></div>`,
})
class Host {
  @ViewChild(UioDatePicker, { static: true }) picker!: UioDatePicker;
}

const ymd = (iso: string): YMD => {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  return { year, month: month - 1, day };
};
const iso = (d: YMD) =>
  `${d.year}-${String(d.month + 1).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

describe("the visible range, as zag pages it", () => {
  it("starts a page on a date's month, or ends one there", () => {
    expect(iso(alignStart(ymd("2026-03-14"), 2, null, null))).toBe("2026-03-01");
    expect(iso(alignEnd(ymd("2026-03-14"), 2, null, null))).toBe("2026-02-01");
  });

  it("keeps the month holding max the last on show", () => {
    // Starting on April would put May on show, past max.
    expect(iso(alignStart(ymd("2026-04-10"), 2, null, ymd("2026-04-20")))).toBe("2026-03-01");
  });

  it("keeps a page from starting before the month holding min", () => {
    expect(iso(alignEnd(ymd("2026-03-10"), 2, ymd("2026-03-05"), null))).toBe("2026-03-01");
  });

  it("leaves the page alone while focus stays on it", () => {
    const page = adjustPage(ymd("2026-04-02"), ymd("2026-03-01"), 2, null, null);
    expect(iso(page.start)).toBe("2026-03-01");
    expect(iso(page.focused)).toBe("2026-04-02");
  });

  it("moves the page on when focus runs off the end, the new month first", () => {
    const page = adjustPage(ymd("2026-05-01"), ymd("2026-03-01"), 2, null, null);
    expect(iso(page.start)).toBe("2026-05-01");
  });

  it("moves the page back when focus runs off the front, the new month last", () => {
    const page = adjustPage(ymd("2026-02-28"), ymd("2026-03-01"), 2, null, null);
    expect(iso(page.start)).toBe("2026-01-01");
  });

  it("holds focus inside min and max without moving the page", () => {
    const page = adjustPage(ymd("2026-05-01"), ymd("2026-03-01"), 2, null, ymd("2026-04-20"));
    expect(iso(page.start)).toBe("2026-03-01");
    expect(iso(page.focused)).toBe("2026-04-20");
  });

  it("turns a whole page at a time, with focus the same months on", () => {
    const next = turnPage(
      { start: ymd("2026-03-01"), focused: ymd("2026-03-14") },
      1,
      2,
      null,
      null,
    );
    expect(iso(next.start)).toBe("2026-05-01");
    expect(iso(next.focused)).toBe("2026-05-14");
    const back = turnPage(next, -1, 2, null, null);
    expect(iso(back.start)).toBe("2026-03-01");
    expect(iso(back.focused)).toBe("2026-03-14");
  });

  it("brings the page to a focused day that is off it", () => {
    const page = followFocus({ start: ymd("2026-03-01"), focused: ymd("2026-07-04") }, 2);
    expect(iso(page.start)).toBe("2026-07-01");
  });
});

describe("UioDatePicker", () => {
  /** The popup is in the CDK's overlay container, which outlives a fixture. */
  let live: { destroy(): void }[] = [];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    for (const fixture of live) fixture.destroy();
    live = [];
    TestBed.resetTestingModule();
  });

  const render = (props: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(Host);
    live.push(fixture);
    const instance = fixture.componentInstance.picker as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries({ locale: "en-US", ...props })) {
      instance[key] = signal(value);
    }
    fixture.detectChanges();
    const picker = fixture.componentInstance.picker;
    const host = fixture.nativeElement as HTMLElement;
    const content = () => document.getElementById(picker.partId("content"))!;
    const tables = () => [...content().querySelectorAll<HTMLElement>('[data-part="table"]')];
    /** A day in its own month's table: a neighbour's table shows it too. */
    const day = (date: string) =>
      content().querySelector<HTMLElement>(
        `[data-part="table-cell-trigger"][data-value="${date}"]:not([data-outside-range])`,
      )!;
    const focusedDays = () =>
      [
        ...content().querySelectorAll<HTMLElement>('[data-part="table-cell-trigger"][data-focus]'),
      ].map((cell) => cell.dataset["value"]);
    const rangeText = () =>
      content().querySelector('[data-part="range-text"]')!.textContent!.trim();
    const button = (part: string) =>
      content().querySelector<HTMLButtonElement>(`[data-part="${part}"]`)!;
    const open = () => {
      picker.show();
      fixture.detectChanges();
    };
    const value = () => (picker.value as unknown as () => string[])();
    const press = (key: string, table = tables()[0]!) => {
      table.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      fixture.detectChanges();
    };
    return {
      fixture,
      picker,
      host,
      tables,
      day,
      focusedDays,
      rangeText,
      button,
      open,
      value,
      press,
    };
  };

  describe("with numOfMonths", () => {
    // The issue's own example.
    const issue = {
      selectionMode: "range",
      numOfMonths: 2,
      value: ["2026-03-10", "2026-03-13"],
      min: "2026-03-05",
      max: "2026-04-20",
    };

    it("draws one table per month, each named after its own", () => {
      const { open, tables, rangeText } = render(issue);
      open();
      expect(tables().map((table) => table.getAttribute("aria-label"))).toEqual([
        "March 2026",
        "April 2026",
      ]);
      expect(new Set(tables().map((table) => table.id)).size).toBe(2);
      expect(rangeText()).toBe("March 2026 - April 2026");
    });

    it("lets 2 April be picked, the end of a range begun in March", () => {
      const { open, day, value } = render(issue);
      open();
      day("2026-03-20").click();
      expect(value()).toEqual(["2026-03-20"]);
      day("2026-04-02").click();
      expect(value()).toEqual(["2026-03-20", "2026-04-02"]);
    });

    it("stops paging at the months holding min and max", () => {
      const { open, button } = render(issue);
      open();
      expect(button("prev-trigger").disabled).toBe(true);
      expect(button("next-trigger").disabled).toBe(true);
    });

    it("moves focus across from March's table into April's, without paging", () => {
      const { open, press, focusedDays, tables, rangeText } = render({
        ...issue,
        value: ["2026-03-31"],
        selectionMode: "single",
      });
      open();
      expect(focusedDays()).toEqual(["2026-03-31"]);
      press("ArrowRight");
      // Only April's own 1 April is focused, not the copy filling March's last week.
      expect(focusedDays()).toEqual(["2026-04-01"]);
      const focused = tables()[1]!.querySelector<HTMLElement>(
        '[data-part="table-cell-trigger"][data-value="2026-04-01"]',
      )!;
      expect(focused.tabIndex).toBe(0);
      expect(rangeText()).toBe("March 2026 - April 2026");
      press("ArrowUp", tables()[1]);
      expect(focusedDays()).toEqual(["2026-03-25"]);
    });

    it("goes to the first and last day on show with Home and End", () => {
      const { open, press, focusedDays } = render({ numOfMonths: 2, value: ["2026-03-14"] });
      open();
      press("End");
      expect(focusedDays()).toEqual(["2026-04-30"]);
      press("Home");
      expect(focusedDays()).toEqual(["2026-03-01"]);
    });

    it("pages by both months at once", () => {
      const { open, button, tables, fixture } = render({ numOfMonths: 2, value: ["2026-03-14"] });
      open();
      button("next-trigger").click();
      fixture.detectChanges();
      expect(tables().map((table) => table.getAttribute("aria-label"))).toEqual([
        "May 2026",
        "June 2026",
      ]);
    });

    it("still draws one month by default", () => {
      const { open, tables, rangeText } = render({ value: ["2026-03-14"] });
      open();
      expect(tables()).toHaveLength(1);
      expect(tables()[0]!.getAttribute("aria-label")).toBe("March 2026");
      expect(rangeText()).toBe("March 2026");
    });
  });

  describe("in multiple mode", () => {
    const several = {
      selectionMode: "multiple",
      label: "Dates",
      name: "dates",
      value: ["2026-03-14", "2026-03-20"],
    };

    it("shows each picked date as a tag, with nothing to type", () => {
      const { host } = render(several);
      const tags = [...host.querySelectorAll(".date-picker__tags [data-tag] .tag__label")];
      expect(tags.map((tag) => tag.textContent?.trim())).toEqual(["03/14/2026", "03/20/2026"]);
      expect(host.querySelector('[data-part="input"]')).toBeNull();
      expect(host.querySelector(".date-picker__tags")!.getAttribute("aria-hidden")).toBe("true");
    });

    it("makes the trigger the field, labelled by the label and the dates", () => {
      const { host, picker } = render(several);
      const trigger = host.querySelector<HTMLElement>('[data-part="trigger"]')!;
      expect(trigger.classList).toContain("date-picker__field");
      expect(host.querySelector("label")!.getAttribute("for")).toBe(trigger.id);
      expect(trigger.getAttribute("aria-labelledby")).toBe(
        `${picker.partId("label:0")} ${picker.partId("value")}`,
      );
      expect(document.getElementById(picker.partId("value"))?.textContent).toBe(
        "03/14/2026, 03/20/2026",
      );
    });

    it("sends the dates as the field shows them, in one entry", () => {
      const { host } = render(several);
      const input = host.querySelector<HTMLInputElement>('input[name="dates"]')!;
      expect(input.value).toBe("03/14/2026, 03/20/2026");
      expect(input.getAttribute("aria-hidden")).toBe("true");
      expect(input.tabIndex).toBe(-1);
    });

    it("removes a date with its tag's button", () => {
      const { host, fixture, value } = render(several);
      const remove = host.querySelector<HTMLButtonElement>('[aria-label="Remove 03/14/2026"]')!;
      expect(remove.tabIndex).toBe(-1);
      remove.click();
      fixture.detectChanges();
      expect(value()).toEqual(["2026-03-20"]);
      expect(host.querySelectorAll(".date-picker__tags [data-tag]")).toHaveLength(1);
    });

    it("offers no remove buttons when read-only or disabled", () => {
      expect(render({ ...several, readOnly: true }).host.querySelector(".tag__remove")).toBeNull();
      expect(
        render({ ...several, disabledInput: true }).host.querySelector(".tag__remove"),
      ).toBeNull();
    });

    it("opens the calendar from the field", () => {
      const { host, fixture, picker } = render(several);
      host.querySelector<HTMLElement>('[data-part="trigger"]')!.click();
      fixture.detectChanges();
      expect((picker.open as unknown as () => boolean)()).toBe(true);
    });

    /** A 120px row, 50px tags and no gap fit one tag beside the 32px "+N". */
    it("marks the tags that do not fit and counts them in a +N tag", () => {
      const width = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth")!;
      const rect = Element.prototype.getBoundingClientRect;
      Object.defineProperty(Element.prototype, "clientWidth", {
        configurable: true,
        get(this: Element) {
          return this.classList.contains("date-picker__tags") ? 120 : 0;
        },
      });
      Element.prototype.getBoundingClientRect = function (this: Element) {
        return { width: this.hasAttribute("data-tag") ? 50 : 0 } as DOMRect;
      };
      try {
        const { host, fixture } = render({
          ...several,
          value: ["2026-03-14", "2026-03-20", "2026-03-27"],
        });
        fixture.detectChanges();
        const tags = [...host.querySelectorAll(".date-picker__tags > [data-tag]")];
        expect(tags.map((tag) => tag.hasAttribute("data-overflowed"))).toEqual([false, true, true]);
        expect(host.querySelector(".date-picker__tag-more")?.textContent).toBe("+2");
      } finally {
        Object.defineProperty(Element.prototype, "clientWidth", width);
        Element.prototype.getBoundingClientRect = rect;
      }
    });

    it("leaves range mode's inputs as they were", () => {
      const { host } = render({ selectionMode: "range", value: ["2026-03-10", "2026-03-13"] });
      expect(host.querySelectorAll('[data-part="input"]')).toHaveLength(2);
      expect(host.querySelector(".date-picker__tags")).toBeNull();
      expect(host.querySelector('[data-part="trigger"]')!.classList).toContain(
        "date-picker__trigger",
      );
    });
  });
});
