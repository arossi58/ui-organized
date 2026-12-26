import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioDatePicker } from "./date-picker.js";

/**
 * Picking a day, by pointer and by keyboard, in each selection mode (#303).
 *
 * Every day refused to be picked from the day the port landed: each cell's
 * `selectable` is an attribute value, `stateFlag(true)` is `""`, and `choose()`
 * read it as a boolean. Nothing caught it because no spec or parity scenario
 * ever picked a day; the gate compares the open calendar, which was right.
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

describe("UioDatePicker picks a day", () => {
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
    // Found by this picker's own id: every test's popup shares one overlay
    // container, so a document-wide query can reach another picker's grid.
    const content = () => document.getElementById(picker.partId("content"))!;
    const day = (iso: string) =>
      content().querySelector<HTMLElement>(
        `[data-part="table-cell-trigger"][data-value="${iso}"]`,
      )!;
    const grid = () => content().querySelector<HTMLElement>('[data-part="table"]')!;
    const open = () => {
      picker.show();
      fixture.detectChanges();
    };
    const value = () => (picker.value as unknown as () => string[])();
    const isOpen = () => (picker.open as unknown as () => boolean)();
    const press = (key: string) => {
      grid().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, day, open, value, isOpen, press };
  };

  it("sets a single date on click, and closes", () => {
    const { day, open, value, isOpen } = render({ value: ["2026-03-14"] });
    open();
    day("2026-03-20").click();
    expect(value()).toEqual(["2026-03-20"]);
    expect(isOpen()).toBe(false);
  });

  it.each(["Enter", " "])("sets the focused date on %j", (key) => {
    const { open, value, press, isOpen } = render({ value: ["2026-03-14"] });
    open();
    press("ArrowRight");
    press(key);
    expect(value()).toEqual(["2026-03-15"]);
    expect(isOpen()).toBe(false);
  });

  it("adds and removes days in multiple mode, staying open", () => {
    const { day, open, value, isOpen } = render({
      value: ["2026-03-14"],
      selectionMode: "multiple",
    });
    open();
    day("2026-03-20").click();
    expect(value()).toEqual(["2026-03-14", "2026-03-20"]);
    day("2026-03-14").click();
    expect(value()).toEqual(["2026-03-20"]);
    expect(isOpen()).toBe(true);
  });

  it("starts a new range over a complete one, then closes it", () => {
    const { day, open, value, isOpen } = render({
      value: ["2026-03-01", "2026-03-05"],
      selectionMode: "range",
    });
    open();
    day("2026-03-20").click();
    expect(value()).toEqual(["2026-03-20"]);
    expect(isOpen()).toBe(true);
    day("2026-03-10").click();
    expect(value()).toEqual(["2026-03-10", "2026-03-20"]);
    expect(isOpen()).toBe(false);
  });

  it("still refuses a day outside min and max", () => {
    const { day, open, value, isOpen } = render({
      value: ["2026-03-14"],
      min: "2026-03-10",
      max: "2026-03-25",
    });
    open();
    day("2026-03-26").click();
    expect(value()).toEqual(["2026-03-14"]);
    expect(isOpen()).toBe(true);
  });

  it("still refuses every day when read-only", () => {
    // `readOnly` itself: it is the `readOnlyInput` signal, taken once at
    // construction, so replacing the input afterwards would not reach it.
    const { day, open, value } = render({ value: ["2026-03-14"], readOnly: true });
    open();
    day("2026-03-20").click();
    expect(value()).toEqual(["2026-03-14"]);
  });
});
