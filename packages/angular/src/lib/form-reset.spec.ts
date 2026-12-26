import {
  Component,
  provideZonelessChangeDetection,
  type ModelSignal,
  type Type,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioCheckbox } from "./checkbox/checkbox.js";
import { UioSelect } from "./select/select.js";
import { UioNumberField } from "./number-field/number-field.js";
import { UioEditable } from "./editable/editable.js";
import { UioAngleSlider } from "./angle-slider/angle-slider.js";
import { UioDateInput } from "./date-input/date-input.js";

/**
 * A form reset puts a bound component back to the value it mounted with, and
 * reports it, so a form control and a two-way binding follow (#320).
 *
 * The parity forms spec covers each component unbound in a real browser.
 * This covers the bound half, which the harness cannot reach: the app owns
 * the value, so a reset that only moved the component's own state, or only
 * the DOM, would leave the app holding the changed value.
 *
 * Signal inputs need the Angular compiler's own transform, which this JIT
 * setup does not run, so a template cannot bind them here (see tabs.spec.ts).
 * Form controls bind through `[formControl]`, a decorated directive; a
 * two-way binding is the model plus its `valueChange`, driven on the
 * component itself.
 */
@Component({
  standalone: true,
  imports: [UioCheckbox, ReactiveFormsModule],
  template: `<form><label uioCheckbox name="accept" [formControl]="control"></label></form>`,
})
class CheckboxHost {
  readonly control = new FormControl(true);
}

@Component({
  standalone: true,
  imports: [UioSelect, ReactiveFormsModule],
  template: `<form>
    <div uioSelect label="Fruit" name="fruit" [options]="options" [formControl]="control"></div>
  </form>`,
})
class SelectHost {
  readonly options = [
    { value: "a", label: "Apple" },
    { value: "b", label: "Banana" },
  ];
  readonly control = new FormControl("b");
}

@Component({
  standalone: true,
  imports: [UioNumberField, ReactiveFormsModule],
  template: `<form>
    <div uioNumberField label="Quantity" name="qty" [formControl]="control"></div>
  </form>`,
})
class NumberFieldHost {
  readonly control = new FormControl<number | null>(3);
}

/** A control that belongs to a `[formGroup]`, beside one that doesn't. */
@Component({
  standalone: true,
  imports: [UioCheckbox, ReactiveFormsModule],
  template: `<form [formGroup]="group">
    <label uioCheckbox name="accept" formControlName="accept"></label>
    <label uioCheckbox name="extra" [formControl]="loose"></label>
  </form>`,
})
class FormGroupHost {
  readonly group = new FormGroup({ accept: new FormControl<boolean | null>(true) });
  readonly loose = new FormControl(true);
}

describe("form reset, bound", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  /** Mounted, rendered, and past the microtask in which the starting value is read. */
  async function render<T>(host: Type<T>) {
    const fixture = TestBed.createComponent(host);
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
    const form = fixture.nativeElement.querySelector("form") as HTMLFormElement;
    return { fixture, app: fixture.componentInstance, form };
  }

  /** The reset, then the task after it in which the components restore themselves. */
  async function reset(
    fixture: { detectChanges(): void; whenStable(): Promise<unknown> },
    form: HTMLFormElement,
  ) {
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it("Checkbox tells its form control", async () => {
    const { fixture, app, form } = await render(CheckboxHost);
    app.control.setValue(false);
    fixture.detectChanges();
    await reset(fixture, form);
    expect(app.control.value).toBe(true);
    expect(form.querySelector<HTMLInputElement>("input")!.checked).toBe(true);
  });

  it("leaves a [formGroup]'s own control to its directive's reset", async () => {
    const { fixture, app, form } = await render(FormGroupHost);
    const accept = app.group.controls.accept;
    accept.setValue(false);
    accept.markAsDirty();
    app.loose.setValue(false);
    fixture.detectChanges();
    await reset(fixture, form);
    // FormGroupDirective reset it, to null as a nullable control does; the
    // component's own restore would have made it dirty again at true.
    expect(accept.value).toBeNull();
    expect(accept.pristine).toBe(true);
    // Not in the group, so no directive reset it: the component did.
    expect(app.loose.value).toBe(true);
  });

  it("Select tells its form control", async () => {
    const { fixture, app, form } = await render(SelectHost);
    app.control.setValue("a");
    fixture.detectChanges();
    await reset(fixture, form);
    // Its options are a signal input, out of reach here: the control is the check.
    expect(app.control.value).toBe("b");
  });

  it("NumberField tells its form control", async () => {
    const { fixture, app, form } = await render(NumberFieldHost);
    app.control.setValue(7);
    fixture.detectChanges();
    await reset(fixture, form);
    expect(app.control.value).toBe(3);
    expect(form.querySelector<HTMLInputElement>("input")!.value).toBe("3");
  });

  /**
   * The component alone, its host moved into a form before the first render,
   * with `value` at `start`: what `[(value)]` hands it.
   */
  async function bound<T>(type: Type<{ value: ModelSignal<T> }>, start: T) {
    const fixture = TestBed.createComponent(type);
    const form = document.body.appendChild(document.createElement("form"));
    form.appendChild(fixture.nativeElement as HTMLElement);
    const component = fixture.componentInstance;
    component.value.set(start);
    const heard: T[] = [];
    component.value.subscribe((next) => heard.push(next));
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
    return { fixture, component, form, heard };
  }

  it("Editable tells its two-way binding", async () => {
    const { fixture, component, form, heard } = await bound(UioEditable, "Ada");
    component.value.set("Grace");
    fixture.detectChanges();
    await reset(fixture, form);
    expect(component.value()).toBe("Ada");
    expect(heard).toContain("Ada");
    form.remove();
  });

  it("AngleSlider tells its two-way binding", async () => {
    const { fixture, component, form, heard } = await bound(UioAngleSlider, 45);
    component.value.set(90);
    fixture.detectChanges();
    await reset(fixture, form);
    expect(component.value()).toBe(45);
    expect(heard).toContain(45);
    form.remove();
  });

  it("DateInput tells its two-way binding", async () => {
    const { fixture, component, form, heard } = await bound(UioDateInput, "2024-03-15");
    component.value.set("2024-04-01");
    fixture.detectChanges();
    await reset(fixture, form);
    expect(component.value()).toBe("2024-03-15");
    expect(heard).toContain("2024-03-15");
    expect(form.querySelector<HTMLInputElement>("input")!.value).toBe("2024-03-15");
    form.remove();
  });

  it("leaves an unchanged control as it was", async () => {
    const { fixture, app, form } = await render(CheckboxHost);
    const dirty = app.control.dirty;
    await reset(fixture, form);
    expect(app.control.value).toBe(true);
    expect(app.control.dirty).toBe(dirty);
  });
});
