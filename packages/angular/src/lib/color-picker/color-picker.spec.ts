import { provideZonelessChangeDetection, signal, type WritableSignal } from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { COLOR_NOTATION_FIELDS, type ColorField, type ColorNotation } from "@ui-organized/core";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioColorPicker } from "./color-picker.js";

/**
 * `format`, the notation the picker emits. `hex` and `oklch` were React's alone,
 * and the template refused to compile with either (#218). The maths here holds
 * neither, so both run on rgba underneath.
 *
 * `value` is a model, written on every change and read straight back, so the
 * emitted string comes back through the parser even for a picker nobody binds:
 * an OKLCH one threw, and a hex one lost its alpha on the next change.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`. That holds for the
 * picker's children too, so the fields are driven through the picker's own
 * handlers rather than typed into.
 */
type Picker = {
  inputFormat: () => ColorNotation;
  onFieldInput(field: ColorField, text: string): void;
  commitField(field: ColorField): void;
};

describe("UioColorPicker format", () => {
  /** Destroyed by hand: the CDK's overlay container outlives a fixture. */
  let live: ComponentFixture<UioColorPicker>[] = [];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    for (const fixture of live) fixture.destroy();
    live = [];
    TestBed.resetTestingModule();
  });

  const render = (props: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(UioColorPicker);
    live.push(fixture);
    const instance = fixture.componentInstance as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries({ label: "Brand", value: "#2563eb", ...props })) {
      instance[key] = signal(value);
    }
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const picker = fixture.componentInstance as unknown as Picker;
    const changes: string[] = [];
    fixture.componentInstance.valueChangeEnd.subscribe((value) => changes.push(value));

    /** A typed edit to one of `notation`'s fields, committed. */
    const type = (notation: ColorNotation, label: string, text: string) => {
      const field = COLOR_NOTATION_FIELDS[notation].find((each) => each.label === label)!;
      picker.onFieldInput(field, text);
      picker.commitField(field);
      fixture.detectChanges();
    };

    return {
      value: instance["value"] as WritableSignal<string>,
      changes,
      type,
      inputFormat: () => picker.inputFormat(),
      trigger: () => host.querySelector(".color-picker__value-text")?.textContent?.trim(),
      submitted: (name: string) =>
        [...host.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)].map((el) => el.value),
      /** The color the picker holds, in the machine's own notation. */
      held: () => host.querySelector<HTMLInputElement>('input[aria-label="Brand"]')?.value,
    };
  };

  it.each([
    ["rgba", "rgba(37, 99, 235, 1)"],
    ["hsla", "hsla(221.21, 83.19%, 53.33%, 1)"],
    ["hex", "#2563EB"],
    ["oklch", "oklch(0.54615 0.21521 262.881)"],
  ])("shows the value on the trigger as %s", (format, expected) => {
    expect(render({ format }).trigger()).toBe(expected);
  });

  it.each([
    ["rgba", "rgba(37, 99, 235, 1)"],
    ["hex", "#2563EB"],
    ["oklch", "oklch(0.54615 0.21521 262.881)"],
  ])("submits %s under the field's name, and only once", (format, expected) => {
    expect(render({ format, name: "brand" }).submitted("brand")).toEqual([expected]);
  });

  it.each([
    ["hex", "hex"],
    ["oklch", "oklch"],
    ["hsla", "hsl"],
    ["rgba", "rgb"],
  ])("opens the fields on %s", (format, expected) => {
    expect(render({ format }).inputFormat()).toBe(expected);
  });

  it("takes an OKLCH value, its own output included", () => {
    const picker = render({ format: "oklch", value: "oklch(0.54615 0.21521 262.881)" });
    expect(picker.trigger()).toBe("oklch(0.54615 0.21521 262.881)");

    picker.type("oklch", "OKLCH", "0.62796 0.25768 29.234");
    expect(picker.changes).toEqual(["oklch(0.62796 0.25768 29.234)"]);
    expect(picker.value()).toBe("oklch(0.62796 0.25768 29.234)");
    expect(picker.trigger()).toBe("oklch(0.62796 0.25768 29.234)");
  });

  it("keeps alpha through a hex value, which has none", () => {
    const picker = render({ format: "hex" });

    picker.type("hex", "A", "0.5");
    expect(picker.value()).toBe("#2563EB");
    expect(picker.held()).toBe("rgba(37, 99, 235, 0.5)");

    picker.type("hex", "HEX", "#ff0000");
    expect(picker.value()).toBe("#FF0000");
    expect(picker.held()).toBe("rgba(255, 0, 0, 0.5)");
  });
});
