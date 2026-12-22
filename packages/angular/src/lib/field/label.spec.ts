import { Component, Input, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioField, UioFieldControl, UioFieldLabel, UioLabel } from "./field.js";

/**
 * A label with no field around it (#208). React's `FieldLabel` is also exported
 * as `Label` and renders on its own as a plain `<label class="field__label">`;
 * this one once threw NG0201, with no `UioFieldContext` to inject.
 *
 * `id` and `for` are signal inputs, which JIT never registers, so they are
 * registered by hand, as the decorator AOT would have emitted
 * (navigation-menu.spec.ts does the same). Without that a static `for` would
 * be bound to nothing and then cleared by the host's `[attr.for]`.
 */
Input({ isSignal: true, alias: "id", required: false } as Input)(UioFieldLabel.prototype, "id");
Input({ isSignal: true, alias: "for", required: false } as Input)(
  UioFieldLabel.prototype,
  "htmlFor",
);

@Component({
  standalone: true,
  imports: [UioLabel, UioFieldLabel],
  template: `
    <label uioLabel>Email address</label>
    <label uioFieldLabel>Email address</label>
    <label uioLabel id="mine" for="email" class="extra">Email address</label>
  `,
})
class Standalone {}

@Component({
  standalone: true,
  imports: [UioField, UioLabel, UioFieldControl],
  template: `<div uioField><label uioLabel>Email</label><input uioFieldControl /></div>`,
})
class InField {}

describe("UioFieldLabel without a field", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const labels = (component: typeof Standalone | typeof InField) => {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll("label")];
  };
  // Less the selector attribute Angular keeps (`uiolabel`), which parity does
  // not compare and no stylesheet reads.
  const attributes = (el: Element) =>
    Object.fromEntries(
      [...el.attributes]
        .filter((attr) => !attr.name.startsWith("uio"))
        .map((attr) => [attr.name, attr.value]),
    );

  it("renders React's plain label, by either name", () => {
    const [bare, field] = labels(Standalone);
    // Exactly React's `<Label>Email address</Label>`: no Ark attributes, no id.
    expect(attributes(bare!)).toEqual({ class: "field__label" });
    expect(bare!.textContent).toBe("Email address");
    expect(attributes(field!)).toEqual({ class: "field__label" });
  });

  it("keeps the caller's id, for and class", () => {
    const [, , own] = labels(Standalone);
    expect(own!.id).toBe("mine");
    expect(own!.htmlFor).toBe("email");
    expect([...own!.classList].sort()).toEqual(["extra", "field__label"]);
    expect(own!.hasAttribute("data-scope")).toBe(false);
  });

  it("is the field's label when it is in one", () => {
    const [label] = labels(InField);
    expect(label!.getAttribute("data-scope")).toBe("field");
    expect(label!.getAttribute("data-part")).toBe("label");
    const input = label!.parentElement!.querySelector("input")!;
    expect(label!.htmlFor).toBe(input.id);
    expect(label!.id).toBe(`${label!.parentElement!.id}:label`);
  });
});
