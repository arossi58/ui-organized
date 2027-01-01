import {
  Component,
  ViewChild,
  provideZonelessChangeDetection,
  signal,
  type Type,
} from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioAngleSlider } from "./angle-slider/angle-slider.js";
import { UioColorPicker } from "./color-picker/color-picker.js";
import { UioCombobox } from "./combobox/combobox.js";
import { UioDatePicker } from "./date-picker/date-picker.js";
import { UioDateRangeInput } from "./date-range-input/date-range-input.js";
import { UioEditable } from "./editable/editable.js";
import { UioFileUpload } from "./file-upload/file-upload.js";
import { UioPromptInput } from "./prompt-input/prompt-input.js";
import { UioRange } from "./range/range.js";
import { UioSignaturePad } from "./signature-pad/signature-pad.js";

/**
 * Angular's own forms on the controls that had no `ControlValueAccessor` (#326).
 *
 * Bound to `[formControl]` they threw (`Cannot read properties of null
 * (reading 'writeValue')` in a production build, "No value accessor" in a dev
 * one), and `ngModel` needs the same provider. Each is checked the way the
 * issue checked the other twenty: the value in both directions, `disable()`,
 * and `touched` once the reader leaves the control. Combobox and Editable had
 * the accessor and never reported touched (the second half of the issue).
 *
 * Every host is the same template with a different selector, because JIT never
 * registers initializer-based inputs (see `select.spec.ts`): only the
 * decorator-based `[formControl]` can be bound here.
 */

// JIT registers no signal queries; PromptInput's textarea is declared by hand,
// as prompt-input.spec.ts does.
ViewChild("textarea", { isSignal: true } as never)(UioPromptInput.prototype, "textarea");

function hostFor<T>(component: Type<T>, selector: string, initial: unknown) {
  const [, tag, attribute] = /^(\w+)\[(\w+)\]$/.exec(selector)!;
  @Component({
    standalone: true,
    imports: [component, ReactiveFormsModule],
    template: `<${tag} ${attribute} [formControl]="control"></${tag}>`,
  })
  class Host {
    readonly control = new FormControl<unknown>(initial);
  }
  return Host;
}

interface Mounted<T> {
  fixture: ComponentFixture<{ control: FormControl<unknown> }>;
  control: FormControl<unknown>;
  component: T;
  host: HTMLElement;
  render(): void;
}

function mount<T>(
  component: Type<T>,
  selector: string,
  initial: unknown,
  props: Record<string, unknown> = {},
): Mounted<T> {
  const fixture = TestBed.createComponent(
    hostFor(component, selector, initial),
  ) as ComponentFixture<{
    control: FormControl<unknown>;
  }>;
  const debug = fixture.debugElement.query(By.directive(component));
  const instance = debug.componentInstance as Record<string, unknown>;
  for (const [key, value] of Object.entries(props)) instance[key] = signal(value);
  fixture.detectChanges();
  return {
    fixture,
    control: fixture.componentInstance.control,
    component: debug.componentInstance as T,
    host: debug.nativeElement as HTMLElement,
    render: () => fixture.detectChanges(),
  };
}

const blur = (element: Element) => {
  element.dispatchEvent(new FocusEvent("blur"));
  element.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
};
const key = (element: Element, name: string) =>
  element.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
const typeInto = (
  element: HTMLInputElement | HTMLTextAreaElement,
  text: string,
  event = "input",
) => {
  element.value = text;
  element.dispatchEvent(new Event(event, { bubbles: true }));
};

describe("Angular forms on every form control", () => {
  let live: { destroy(): void }[] = [];
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    for (const fixture of live) fixture.destroy();
    live = [];
    TestBed.resetTestingModule();
  });
  const track = <T>(mounted: Mounted<T>) => {
    live.push(mounted.fixture);
    return mounted;
  };

  describe("UioAngleSlider", () => {
    const render = () => track(mount(UioAngleSlider, "div[uioAngleSlider]", 30));
    const thumb = (host: HTMLElement) => host.querySelector<HTMLElement>('[data-part="thumb"]')!;

    it("takes the control's value and reports a turn", () => {
      const { control, host, render: update } = render();
      expect(host.querySelector<HTMLInputElement>("input")!.value).toBe("30");
      control.setValue(90);
      update();
      expect(host.querySelector<HTMLInputElement>("input")!.value).toBe("90");
      key(thumb(host), "ArrowRight");
      update();
      expect(control.value).toBe(91);
    });

    it("is disabled by the form, and touched on leaving the thumb", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(thumb(host).getAttribute("data-disabled")).toBe("");
      control.enable();
      update();
      blur(thumb(host));
      expect(control.touched).toBe(true);
    });
  });

  describe("UioRange", () => {
    const render = () => track(mount(UioRange, "div[uioRange]", 40));
    const thumb = (host: HTMLElement) => host.querySelector<HTMLElement>('[data-part="thumb"]')!;

    it("takes the control's value and reports a step", () => {
      const { control, host, render: update } = render();
      expect(thumb(host).getAttribute("aria-valuenow")).toBe("40");
      control.setValue(60);
      update();
      expect(thumb(host).getAttribute("aria-valuenow")).toBe("60");
      key(thumb(host), "ArrowRight");
      update();
      expect(control.value).toBe(61);
    });

    it("is disabled by the form, and touched on leaving the thumb", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(thumb(host).getAttribute("aria-disabled")).toBe("true");
      control.enable();
      update();
      blur(thumb(host));
      expect(control.touched).toBe(true);
    });
  });

  describe("UioColorPicker", () => {
    const render = () => track(mount(UioColorPicker, "div[uioColorPicker]", "#ff0000"));
    const trigger = (host: HTMLElement) =>
      host.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;

    it("takes the control's value and reports a choice", () => {
      const { control, component, render: update } = render();
      expect(component.value()).toBe("#ff0000");
      control.setValue("#00ff00");
      update();
      expect(component.value()).toBe("#00ff00");
      (component as unknown as { choose(swatch: string): void }).choose("#0000ff");
      update();
      // In the picker's own notation, as `valueChange` reports it.
      expect(control.value).toBe("rgba(0, 0, 255, 1)");
      expect(control.value).toBe(component.value());
    });

    it("is disabled by the form, and touched on leaving the trigger", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(trigger(host).disabled).toBe(true);
      control.enable();
      update();
      blur(trigger(host));
      expect(control.touched).toBe(true);
    });
  });

  describe("UioDatePicker", () => {
    const render = () => track(mount(UioDatePicker, "div[uioDatePicker]", ["2026-03-14"]));
    const input = (host: HTMLElement) =>
      host.querySelector<HTMLInputElement>('[data-part="input"]')!;

    it("takes the control's value and reports a typed date", () => {
      const { control, component, host, render: update } = render();
      expect(component.value()).toEqual(["2026-03-14"]);
      control.setValue(["2026-04-01"]);
      update();
      expect(component.value()).toEqual(["2026-04-01"]);
      // As the field shows it, in the app's LOCALE_ID, en-US here.
      typeInto(input(host), "05/02/2026", "change");
      update();
      expect(control.value).toEqual(["2026-05-02"]);
    });

    it("is disabled by the form, and touched on leaving the input", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(input(host).disabled).toBe(true);
      expect(host.querySelector<HTMLButtonElement>('[data-part="trigger"]')!.disabled).toBe(true);
      control.enable();
      update();
      blur(input(host));
      expect(control.touched).toBe(true);
    });
  });

  describe("UioDateRangeInput", () => {
    const render = () =>
      track(
        mount(UioDateRangeInput, "div[uioDateRangeInput]", {
          start: "2026-03-01",
          end: "2026-03-09",
        }),
      );
    const inputs = (host: HTMLElement) => [...host.querySelectorAll<HTMLInputElement>("input")];

    it("takes the control's value and reports a typed end", () => {
      const { control, host, render: update } = render();
      expect(inputs(host).map((el) => el.value)).toEqual(["2026-03-01", "2026-03-09"]);
      control.setValue({ start: "2026-04-01", end: "2026-04-05" });
      update();
      expect(inputs(host).map((el) => el.value)).toEqual(["2026-04-01", "2026-04-05"]);
      typeInto(inputs(host)[1]!, "2026-04-20");
      update();
      expect(control.value).toEqual({ start: "2026-04-01", end: "2026-04-20" });
    });

    it("is disabled by the form, and touched on leaving an end", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(inputs(host).every((el) => el.disabled)).toBe(true);
      control.enable();
      update();
      blur(inputs(host)[0]!);
      expect(control.touched).toBe(true);
    });
  });

  describe("UioFileUpload", () => {
    const render = () => track(mount(UioFileUpload, "div[uioFileUpload]", []));
    const names = (host: HTMLElement) =>
      [...host.querySelectorAll('[data-part="item-name"]')].map((el) => el.textContent?.trim());

    it("takes the control's files and reports a pick", () => {
      const { control, host, render: update } = render();
      control.setValue([new File(["a"], "set.txt", { type: "text/plain" })]);
      update();
      expect(names(host)).toEqual(["set.txt"]);
      const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
      Object.defineProperty(input, "files", {
        value: [new File(["b"], "picked.txt", { type: "text/plain" })],
        configurable: true,
      });
      input.dispatchEvent(new Event("change", { bubbles: true }));
      update();
      expect((control.value as File[]).map((file) => file.name)).toEqual(["picked.txt"]);
    });

    it("is disabled by the form, and touched once focus leaves it", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      const dropzone = host.querySelector<HTMLElement>('[data-part="dropzone"]')!;
      expect(dropzone.getAttribute("aria-disabled")).toBe("true");
      control.enable();
      update();
      blur(dropzone);
      expect(control.touched).toBe(true);
    });
  });

  describe("UioSignaturePad", () => {
    const render = () => track(mount(UioSignaturePad, "div[uioSignaturePad]", ["M 1 1 L 2 2"]));
    const control$ = (host: HTMLElement) =>
      host.querySelector<HTMLElement>('[data-part="control"]')!;

    it("takes the control's strokes and reports clearing", () => {
      const { control, component, host, render: update } = render();
      expect(host.querySelector<HTMLInputElement>("input")!.value).toBe("M 1 1 L 2 2");
      control.setValue(["M 3 3 L 4 4"]);
      update();
      expect(component.paths()).toEqual(["M 3 3 L 4 4"]);
      component.clear();
      update();
      expect(control.value).toEqual([]);
    });

    it("is disabled by the form, and touched on leaving the pad", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(control$(host).getAttribute("data-disabled")).toBe("");
      control.enable();
      update();
      blur(control$(host));
      expect(control.touched).toBe(true);
    });
  });

  describe("UioPromptInput", () => {
    const render = () => track(mount(UioPromptInput, "form[uioPromptInput]", "Hello"));
    const textarea = (host: HTMLElement) => host.querySelector<HTMLTextAreaElement>("textarea")!;

    it("takes the control's text and reports typing", () => {
      const { control, host, render: update } = render();
      expect(textarea(host).value).toBe("Hello");
      control.setValue("Hi there");
      update();
      expect(textarea(host).value).toBe("Hi there");
      typeInto(textarea(host), "Bye");
      update();
      expect(control.value).toBe("Bye");
    });

    it("is disabled by the form, and touched on leaving the textarea", () => {
      const { control, host, render: update } = render();
      control.disable();
      update();
      expect(textarea(host).disabled).toBe(true);
      expect(host.getAttribute("data-disabled")).toBe("true");
      control.enable();
      update();
      blur(textarea(host));
      expect(control.touched).toBe(true);
    });
  });

  describe("[(ngModel)], through the same accessor", () => {
    @Component({
      standalone: true,
      imports: [UioRange, UioPromptInput, FormsModule],
      template: `
        <div uioRange [(ngModel)]="amount"></div>
        <form uioPromptInput [(ngModel)]="draft" [ngModelOptions]="{ standalone: true }"></form>
      `,
    })
    class ModelHost {
      amount = 20;
      draft = "Hi";
    }

    it("follows the model both ways, PromptInput's form host included", async () => {
      const fixture = TestBed.createComponent(ModelHost);
      live.push(fixture);
      fixture.detectChanges();
      // ngModel writes its first value a tick after the first pass.
      await fixture.whenStable();
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      const thumb = host.querySelector<HTMLElement>('[data-part="thumb"]')!;
      const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
      expect(thumb.getAttribute("aria-valuenow")).toBe("20");
      expect(textarea.value).toBe("Hi");
      key(thumb, "ArrowRight");
      typeInto(textarea, "Bye");
      fixture.detectChanges();
      expect(fixture.componentInstance.amount).toBe(21);
      expect(fixture.componentInstance.draft).toBe("Bye");
    });
  });

  describe("touched, on the two that had an accessor", () => {
    it("UioCombobox is touched once its input loses focus", () => {
      const { control, host } = track(
        mount(UioCombobox, "div[uioCombobox]", null, {
          options: [
            { value: "a", label: "Apple" },
            { value: "b", label: "Banana" },
          ],
        }),
      );
      blur(host.querySelector('[data-part="input"]')!);
      expect(control.touched).toBe(true);
    });

    it("UioEditable is touched once an edit is saved with Enter", () => {
      const {
        control,
        component,
        host,
        render: update,
      } = track(mount(UioEditable, "div[uioEditable]", "Vinny"));
      component.edit();
      update();
      const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
      typeInto(input, "Tony");
      key(input, "Enter");
      update();
      expect(control.value).toBe("Tony");
      expect(control.touched).toBe(true);
    });

    it("UioEditable is touched once an edit is cancelled with Escape", () => {
      const {
        control,
        component,
        host,
        render: update,
      } = track(mount(UioEditable, "div[uioEditable]", "Vinny"));
      component.edit();
      update();
      key(host.querySelector('[data-part="input"]')!, "Escape");
      update();
      expect(control.touched).toBe(true);
    });
  });
});
