import { Component, provideZonelessChangeDetection, signal, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioRadioGroup } from "./radio.js";
import { UioRadioCardGroup } from "../radio-card-group/radio-card-group.js";
import { UioCheckboxCardGroup } from "../checkbox-card-group/checkbox-card-group.js";

/**
 * Hover on the groups' items is what zag reports: set on `pointermove`, cleared
 * on `pointerleave`. A browser fires `mouseenter` when the page moves
 * an item under a pointer that is standing still, which zag never counts as a
 * hover. See UioInteractionState, which does the same for Checkbox and Switch.
 */
@Component({
  standalone: true,
  imports: [UioRadioGroup],
  template: `<div uioRadioGroup aria-label="Fruit"></div>`,
})
class RadioHost {}

@Component({
  standalone: true,
  imports: [UioRadioCardGroup],
  template: `<div uioRadioCardGroup aria-label="Fruit"></div>`,
})
class RadioCardHost {}

@Component({
  standalone: true,
  imports: [UioCheckboxCardGroup],
  template: `<div uioCheckboxCardGroup aria-label="Fruit"></div>`,
})
class CheckboxCardHost {}

const OPTIONS = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
];

const CASES: [string, Type<unknown>, Type<unknown>][] = [
  ["RadioGroup", RadioHost, UioRadioGroup],
  ["RadioCardGroup", RadioCardHost, UioRadioCardGroup],
  ["CheckboxCardGroup", CheckboxCardHost, UioCheckboxCardGroup],
];

describe.each(CASES)("%s item hover", (_name, host, group) => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  it("hovers when the pointer moves over an item, not when one slides under a still pointer", () => {
    const fixture = TestBed.createComponent(host);
    const instance = fixture.debugElement.query(By.directive(group)).componentInstance as Record<
      string,
      unknown
    >;
    // A signal input cannot be bound under JIT; see radio.spec.ts.
    instance["options"] = signal(OPTIONS);
    fixture.detectChanges();
    const item = fixture.nativeElement.querySelector("label") as HTMLLabelElement;

    item.dispatchEvent(new MouseEvent("mouseenter"));
    fixture.detectChanges();
    expect(item.hasAttribute("data-hover")).toBe(false);

    item.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    fixture.detectChanges();
    expect(item.hasAttribute("data-hover")).toBe(true);

    item.dispatchEvent(new PointerEvent("pointerleave"));
    fixture.detectChanges();
    expect(item.hasAttribute("data-hover")).toBe(false);
  });
});
