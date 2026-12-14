import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioTextArea } from "./text-area.js";

/**
 * The forms integration, which the parity gate cannot see — see
 * `field.spec.ts` for why these bind through `[formControl]`.
 */
@Component({
  standalone: true,
  imports: [UioTextArea, ReactiveFormsModule],
  template: `<div uioTextArea [formControl]="control"></div>`,
})
class Host {
  readonly control = new FormControl("");
}

@Component({
  standalone: true,
  imports: [UioTextArea],
  template: `<div uioTextArea></div>`,
})
class Plain {
  @ViewChild(UioTextArea, { static: true }) area!: UioTextArea;
}

describe("UioTextArea as a form control", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const textarea = fixture.nativeElement.querySelector("textarea") as HTMLTextAreaElement;
    return { fixture, textarea };
  };

  it("writes the form's value into the control", () => {
    const { fixture, textarea } = render();
    fixture.componentInstance.control.setValue("a long answer");
    fixture.detectChanges();
    expect(textarea.value).toBe("a long answer");
  });

  it("reports typing back to the form", () => {
    const { fixture, textarea } = render();
    textarea.value = "typed";
    textarea.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe("typed");
  });

  it("takes its disabled state from the form as well as from the caller", () => {
    const { fixture, textarea } = render();
    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    expect(textarea.disabled).toBe(true);
  });

  it("marks itself touched on blur", () => {
    const { fixture, textarea } = render();
    expect(fixture.componentInstance.control.touched).toBe(false);
    textarea.dispatchEvent(new Event("blur"));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.touched).toBe(true);
  });
});

describe("UioTextArea's value and maxLength", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  it("writes maxlength onto the control only when given", () => {
    const plain = TestBed.createComponent(Plain);
    plain.detectChanges();
    expect(plain.nativeElement.querySelector("textarea").hasAttribute("maxlength")).toBe(false);

    const fixture = TestBed.createComponent(Plain);
    const instance = fixture.componentInstance.area as unknown as Record<string, unknown>;
    instance["maxLength"] = signal(280);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("textarea").getAttribute("maxlength")).toBe("280");
  });

  it("takes a value from code and reports typing through it", () => {
    const fixture = TestBed.createComponent(Plain);
    fixture.detectChanges();
    const area = fixture.componentInstance.area;
    const textarea = fixture.nativeElement.querySelector("textarea") as HTMLTextAreaElement;
    area.value.set("draft");
    fixture.detectChanges();
    expect(textarea.value).toBe("draft");

    textarea.value = "draft two";
    textarea.dispatchEvent(new Event("input"));
    expect(area.value()).toBe("draft two");
  });
});
