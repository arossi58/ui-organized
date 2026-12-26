import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { TYPEAHEAD_TIMEOUT } from "@ui-organized/core";
import { UioSelect, type SelectOption } from "./select.js";

/**
 * The forms integration and the keyboard — the two halves of a Select the
 * browser parity gate cannot reach.
 *
 * The gate compares four rendered trees, and three of those libraries have no
 * forms integration to compare against: `ControlValueAccessor` is a capability
 * this library has and React's does not, so it is tested here or nowhere. The
 * keyboard is the other half: the gate presses one arrow key to make
 * `[data-highlighted]` exist, and everything past that first press lives here.
 *
 * `options` is assigned onto the instance rather than bound. JIT does not
 * register initializer-based inputs, and `useDefineForClassFields: false` — the
 * flag this whole package depends on — makes every one of them a plain instance
 * property that a spec can replace with a writable signal. That is exactly what
 * `part.spec.ts` does, and the parity harness covers real binding against the
 * built package.
 */
const FRUIT: SelectOption[] = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry", disabled: true },
];

/** The lists in issues 304 and 305. */
const COUNTRIES: SelectOption[] = [
  { value: "us", label: "United States" },
  { value: "ca", label: "Canada" },
  { value: "mx", label: "Mexico" },
];

/** Longer than a type-ahead search waits for its next key. */
const pause = () => new Promise((resolve) => setTimeout(resolve, TYPEAHEAD_TIMEOUT + 50));

@Component({
  standalone: true,
  imports: [UioSelect, ReactiveFormsModule],
  template: `<div uioSelect [formControl]="control"></div>`,
})
class Host {
  @ViewChild(UioSelect, { static: true }) select!: UioSelect;
  readonly control = new FormControl<string | null>(null);
}

describe("UioSelect", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = (options: SelectOption[] = FRUIT, inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(Host);
    // Before the first pass, so the popup is rendered with them.
    const select = fixture.componentInstance.select as unknown as Record<string, unknown>;
    select["options"] = signal(options);
    for (const [name, value] of Object.entries(inputs)) select[name] = signal(value);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const trigger = host.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
    const valueText = host.querySelector<HTMLElement>('[data-part="value-text"]')!;
    const native = host.querySelector<HTMLSelectElement>("select")!;
    const content = () =>
      document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="content"]')!;
    const items = () => [
      ...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [data-part="item"]'),
    ];
    const press = (key: string) => {
      content().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      fixture.detectChanges();
    };
    const pressTrigger = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
      trigger.dispatchEvent(event);
      fixture.detectChanges();
      return event;
    };
    const highlighted = () =>
      items()
        .filter((item) => item.hasAttribute("data-highlighted"))
        .map((item) => item.getAttribute("data-value"));
    return {
      fixture,
      host,
      trigger,
      valueText,
      native,
      content,
      items,
      press,
      pressTrigger,
      highlighted,
    };
  };

  it("submits the value it starts with, not the first option (#317)", () => {
    const fixture = TestBed.createComponent(Host);
    (fixture.componentInstance.select as unknown as Record<string, unknown>)["options"] =
      signal(FRUIT);
    // Before the first pass: the select's own [value] then runs before its
    // options exist, and selects nothing.
    fixture.componentInstance.control.setValue("b");
    fixture.detectChanges();
    const native = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>(
      "select",
    )!;
    expect(native.value).toBe("b");
    expect([...native.selectedOptions].map((option) => option.value)).toEqual(["b"]);
  });

  it("writes the form's value into the trigger and the control a form submits", () => {
    const { fixture, valueText, native } = render();
    fixture.componentInstance.control.setValue("b");
    fixture.detectChanges();
    expect(valueText.textContent).toBe("Banana");
    // The visible trigger is a button; this is what actually gets posted.
    expect(native.value).toBe("b");
    // Ark drops the placeholder option once there is an answer — leaving it
    // would offer "no answer" as a choice long after one was made.
    expect([...native.options].map((option) => option.value)).toEqual(["a", "b", "c"]);
    fixture.destroy();
  });

  it("reports a choice back to the form", () => {
    const { fixture, trigger, items } = render();
    trigger.click();
    fixture.detectChanges();
    items()[1]!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe("b");
    fixture.destroy();
  });

  it("takes its disabled state from the form as well as from the caller", () => {
    // `control.disable()` has to reach the parts the stylesheet dims, not just
    // keep the value out of the form.
    const { fixture, host, trigger, native } = render();
    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute("data-disabled")).toBe("");
    expect(host.querySelector('[data-part="value-text"]')!.getAttribute("data-disabled")).toBe("");
    expect(native.disabled).toBe(true);

    // And a disabled select cannot be opened by any route.
    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("marks itself touched on blur", () => {
    const { fixture, trigger } = render();
    expect(fixture.componentInstance.control.touched).toBe(false);
    trigger.dispatchEvent(new FocusEvent("blur"));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.destroy();
  });

  it("focuses the listbox and highlights nothing until there is a selection", () => {
    const { fixture, trigger, content } = render();
    trigger.click();
    fixture.detectChanges();
    // Focus on the listbox, the option only *named* — see the class note.
    expect(document.activeElement).toBe(content());
    expect(content().getAttribute("aria-activedescendant")).toBeNull();
    fixture.destroy();
  });

  it("opens onto the current selection", () => {
    const { fixture, trigger, content, items } = render();
    fixture.componentInstance.control.setValue("b");
    fixture.detectChanges();
    trigger.click();
    fixture.detectChanges();
    expect(content().getAttribute("aria-activedescendant")).toBe(items()[1]!.id);
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    fixture.destroy();
  });

  it("steps over a disabled option, and stops at the last one it can reach", () => {
    // Cherry is disabled. An arrow key that landed on it would look right and
    // do nothing on Enter; one that wrapped would be Angular's alone.
    const { fixture, trigger, items, press } = render();
    trigger.click();
    fixture.detectChanges();
    press("ArrowDown");
    press("ArrowDown");
    press("ArrowDown");
    expect(items()[2]!.hasAttribute("data-highlighted")).toBe(false);
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    fixture.destroy();
  });

  it("stops at both ends rather than wrapping, as zag's select does (#304)", () => {
    // loopFocus is off for a select and on for a combobox.
    const { fixture, trigger, press, highlighted } = render(COUNTRIES);
    fixture.componentInstance.control.setValue("ca");
    fixture.detectChanges();
    trigger.click();
    fixture.detectChanges();
    const seen: (string | null | undefined)[] = [];
    for (let i = 0; i < 3; i++) {
      press("ArrowDown");
      seen.push(highlighted()[0]);
    }
    expect(seen).toEqual(["mx", "mx", "mx"]);
    for (let i = 0; i < 3; i++) press("ArrowUp");
    expect(highlighted()).toEqual(["us"]);
    fixture.destroy();
  });

  it("goes to the ends with Home and End from anywhere in the list", () => {
    const { fixture, trigger, press, highlighted } = render(COUNTRIES);
    fixture.componentInstance.control.setValue("ca");
    fixture.detectChanges();
    trigger.click();
    fixture.detectChanges();
    press("Home");
    expect(highlighted()).toEqual(["us"]);
    press("End");
    expect(highlighted()).toEqual(["mx"]);
    fixture.destroy();
  });

  it("open, highlights the next option starting with a typed letter, and Enter chooses it (#305)", () => {
    const { fixture, trigger, press, highlighted } = render(COUNTRIES);
    fixture.componentInstance.control.setValue("ca");
    fixture.detectChanges();
    trigger.click();
    fixture.detectChanges();
    // From Canada, round the end of the list to United States.
    press("U");
    expect(highlighted()).toEqual(["us"]);
    expect(fixture.componentInstance.control.value).toBe("ca");
    press("Enter");
    expect(fixture.componentInstance.control.value).toBe("us");
    fixture.destroy();
  });

  it("open, passes over a disabled option when typing", () => {
    const { fixture, trigger, press, highlighted } = render();
    trigger.click();
    fixture.detectChanges();
    press("c");
    expect(highlighted()).toEqual([]);
    fixture.destroy();
  });

  it("closed, chooses the typed option from the trigger without opening (#305)", () => {
    const { fixture, trigger, content, valueText, pressTrigger } = render(COUNTRIES);
    fixture.componentInstance.control.setValue("ca");
    fixture.detectChanges();
    trigger.focus();
    const event = pressTrigger("m");
    expect(event.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.control.value).toBe("mx");
    expect(valueText.textContent).toBe("Mexico");
    expect(content().getAttribute("data-state")).toBe("closed");
    // A shortcut is not typing.
    pressTrigger("u", { ctrlKey: true });
    pressTrigger("u", { metaKey: true });
    expect(fixture.componentInstance.control.value).toBe("mx");
    fixture.destroy();
  });

  it("takes Space as part of a search in progress, and as choosing once it has lapsed", async () => {
    const CITIES: SelectOption[] = [
      { value: "lp", label: "La Paz" },
      { value: "lg", label: "Lagos" },
      { value: "li", label: "Lima" },
    ];
    const { fixture, trigger, content, press, highlighted } = render(CITIES);
    trigger.click();
    fixture.detectChanges();
    // "la" moves on to Lagos; Space keeps the search going rather than
    // choosing it, and "la p" lands back on La Paz.
    for (const key of ["l", "a"]) press(key);
    expect(highlighted()).toEqual(["lg"]);
    for (const key of [" ", "p"]) press(key);
    expect(highlighted()).toEqual(["lp"]);
    expect(content().getAttribute("data-state")).toBe("open");

    await pause();
    press(" ");
    expect(fixture.componentInstance.control.value).toBe("lp");
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("with multiple, ignores a typed letter while closed, as zag guards it", () => {
    const { fixture, trigger, content, pressTrigger } = render(COUNTRIES, { multiple: true });
    trigger.focus();
    pressTrigger("m");
    expect(fixture.componentInstance.control.value).toBeNull();
    // Nothing was searched for, so Space still opens.
    pressTrigger(" ");
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("closed, opens on Space unless a search from the trigger is in progress", async () => {
    const { fixture, trigger, content, pressTrigger } = render(COUNTRIES);
    trigger.focus();
    pressTrigger("c");
    expect(fixture.componentInstance.control.value).toBe("ca");
    pressTrigger(" ");
    expect(content().getAttribute("data-state")).toBe("closed");
    await pause();
    pressTrigger(" ");
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("chooses with Enter, closes, and hands focus back to the trigger", () => {
    const { fixture, trigger, content, press } = render();
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    press("ArrowDown");
    press("Enter");
    expect(fixture.componentInstance.control.value).toBe("a");
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(document.activeElement).toBe(trigger);
    fixture.destroy();
  });

  it("opens from the trigger's keyboard, not only from a click", () => {
    const { fixture, trigger, content } = render();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("closes on Escape without changing the value", () => {
    const { fixture, trigger, content, press } = render();
    fixture.componentInstance.control.setValue("a");
    fixture.detectChanges();
    trigger.click();
    fixture.detectChanges();
    press("ArrowDown");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(fixture.componentInstance.control.value).toBe("a");
    fixture.destroy();
  });
});
