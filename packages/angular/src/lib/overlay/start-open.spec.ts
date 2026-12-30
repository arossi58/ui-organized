import {
  Component,
  ErrorHandler,
  PLATFORM_ID,
  ViewChild,
  provideZonelessChangeDetection,
  signal,
  type Type,
  type WritableSignal,
} from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioColorPicker } from "../color-picker/color-picker.js";
import { UioCombobox } from "../combobox/combobox.js";
import {
  UioContextMenu,
  UioContextMenuItem,
  UioContextMenuTrigger,
} from "../context-menu/context-menu.js";
import { UioDatePicker } from "../date-picker/date-picker.js";
import { UioPopover, UioPopoverTrigger } from "../popover/popover.js";
import { UioSelect } from "../select/select.js";

/**
 * Popups that are open from the first render.
 *
 * Focus (#380): zag moves focus into a popover, a date picker, a colour picker
 * or a select's list on the open *transition*, never for a machine that starts open, so in
 * React, Vue and Svelte focus stays on the page. Angular took it on page load.
 * Opening one afterwards, by its trigger or by `open` going from false to true,
 * still moves focus in. A modal popover takes it either way: zag's focus trap
 * is an effect of the open state.
 *
 * And on the server, where a ContextMenu measured its trigger area (#374) and a
 * Combobox built its live regions (#375), both of which threw there.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`.
 */

@Component({
  standalone: true,
  imports: [UioPopover, UioPopoverTrigger],
  template: `
    <button id="page">Elsewhere on the page</button>
    <button uioPopoverTrigger [popover]="popover">Open</button>
    <uio-popover #popover="uioPopover">
      <button>Inside</button>
    </uio-popover>
  `,
})
class PopoverHost {
  @ViewChild("popover", { static: true }) popover!: UioPopover;
}

@Component({
  standalone: true,
  imports: [UioDatePicker],
  template: `<div uioDatePicker></div>`,
})
class DatePickerHost {
  @ViewChild(UioDatePicker, { static: true }) picker!: UioDatePicker;
}

@Component({
  standalone: true,
  imports: [UioContextMenu, UioContextMenuTrigger, UioContextMenuItem],
  template: `
    <div uioContextMenuTrigger [contextMenu]="m">Right-click here</div>
    <uio-context-menu #m="uioContextMenu">
      <div uioContextMenuItem value="a">Cut</div>
    </uio-context-menu>
  `,
})
class ContextMenuHost {
  @ViewChild(UioContextMenu, { static: true }) menu!: UioContextMenu;
}

@Component({
  standalone: true,
  imports: [UioCombobox],
  template: `<div uioCombobox></div>`,
})
class ComboboxHost {
  @ViewChild(UioCombobox, { static: true }) combobox!: UioCombobox;
}

/** Replace a component's inputs with writable signals, before its first render. */
function setInputs(instance: object, props: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(props)) {
    (instance as Record<string, unknown>)[key] = signal(value);
  }
}

const openSignal = (instance: { open: unknown }) => instance.open as WritableSignal<boolean>;

/** The CDK's overlay container outlives a fixture, so each is destroyed by hand. */
let live: ComponentFixture<unknown>[] = [];
afterEach(() => {
  for (const fixture of live) fixture.destroy();
  live = [];
  TestBed.resetTestingModule();
  (document.activeElement as HTMLElement | null)?.blur();
});

function create<T>(type: Type<T>): ComponentFixture<T> {
  const fixture = TestBed.createComponent(type);
  live.push(fixture as ComponentFixture<unknown>);
  return fixture;
}

describe("a popup open from the first render leaves focus on the page (#380)", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  describe("UioPopover", () => {
    const render = (props: Record<string, unknown>) => {
      const fixture = create(PopoverHost);
      const { popover } = fixture.componentInstance;
      setInputs(popover, props);
      fixture.detectChanges();
      const content = () => document.getElementById(popover.popoverContext.partId("content"))!;
      return { fixture, popover, content };
    };

    it("does not take focus when it starts open", () => {
      const { content } = render({ open: true });
      expect(content().getAttribute("data-state")).toBe("open");
      expect(content().contains(document.activeElement)).toBe(false);
    });

    it("takes it when `open` goes from false to true after the first render", () => {
      const { fixture, popover, content } = render({ open: false });
      openSignal(popover).set(true);
      fixture.detectChanges();
      expect(document.activeElement?.textContent).toBe("Inside");
      expect(content().contains(document.activeElement)).toBe(true);
    });

    it("takes it when it is opened again after starting open", () => {
      const { fixture, popover, content } = render({ open: true });
      popover.hide();
      fixture.detectChanges();
      const trigger = fixture.nativeElement.querySelector("[uioPopoverTrigger]") as HTMLElement;
      trigger.click();
      fixture.detectChanges();
      expect(content().contains(document.activeElement)).toBe(true);
    });

    it("takes it when it starts open as a modal, as zag's focus trap does", () => {
      const { content } = render({ open: true, modal: true });
      expect(content().contains(document.activeElement)).toBe(true);
    });
  });

  describe("UioDatePicker", () => {
    const render = (props: Record<string, unknown>) => {
      const fixture = create(DatePickerHost);
      const { picker } = fixture.componentInstance;
      setInputs(picker, { locale: "en-US", value: ["2026-03-14"], ...props });
      fixture.detectChanges();
      const content = () => document.getElementById(picker.partId("content"))!;
      return { fixture, picker, content };
    };

    it("does not take focus when it starts open", () => {
      const { content } = render({ open: true });
      expect(content().getAttribute("data-state")).toBe("open");
      expect(content().contains(document.activeElement)).toBe(false);
    });

    it("focuses the chosen day when it is opened after the first render", () => {
      const { fixture, picker } = render({ open: false });
      picker.show();
      fixture.detectChanges();
      expect(document.activeElement?.getAttribute("data-value")).toBe("2026-03-14");
    });

    it("focuses the chosen day when `open` goes from false to true", () => {
      const { fixture, picker } = render({ open: false });
      openSignal(picker).set(true);
      fixture.detectChanges();
      expect(document.activeElement?.getAttribute("data-value")).toBe("2026-03-14");
    });
  });

  describe("UioColorPicker", () => {
    const render = (props: Record<string, unknown>) => {
      const fixture = create(UioColorPicker);
      const picker = fixture.componentInstance;
      setInputs(picker, { label: "Brand", value: "#2563eb", ...props });
      fixture.detectChanges();
      const content = () =>
        picker.anchored.overlayRef!.overlayElement.querySelector<HTMLElement>(
          '[data-part="content"]',
        )!;
      return { fixture, picker, content };
    };

    it("does not take focus when it starts open", () => {
      const { content } = render({ open: true });
      expect(content().getAttribute("data-state")).toBe("open");
      expect(content().contains(document.activeElement)).toBe(false);
    });

    it("takes it when `open` goes from false to true after the first render", () => {
      const { fixture, picker, content } = render({ open: false });
      openSignal(picker).set(true);
      fixture.detectChanges();
      expect(content().contains(document.activeElement)).toBe(true);
    });

    it("takes it when it is opened again after starting open", () => {
      const { fixture, picker, content } = render({ open: true });
      picker.hide();
      fixture.detectChanges();
      picker.show();
      fixture.detectChanges();
      expect(content().contains(document.activeElement)).toBe(true);
    });
  });
  describe("UioSelect", () => {
    const render = (props: Record<string, unknown>) => {
      const fixture = create(UioSelect);
      const select = fixture.componentInstance;
      setInputs(select, {
        label: "Fruit",
        options: [
          { value: "a", label: "Apple" },
          { value: "b", label: "Banana" },
        ],
        ...props,
      });
      fixture.detectChanges();
      const content = () =>
        document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="content"]')!;
      return { fixture, select, content };
    };

    it("does not take focus when it starts open", () => {
      const { content } = render({ open: true });
      expect(content().getAttribute("data-state")).toBe("open");
      expect(content().contains(document.activeElement)).toBe(false);
    });

    it("takes it when `open` goes from false to true after the first render", () => {
      const { fixture, select, content } = render({ open: false });
      openSignal(select).set(true);
      fixture.detectChanges();
      expect(content().contains(document.activeElement)).toBe(true);
    });

    it("takes it when it is opened again after starting open", () => {
      const { fixture, select, content } = render({ open: true });
      openSignal(select).set(false);
      fixture.detectChanges();
      (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('[data-part="trigger"]')!
        .click();
      fixture.detectChanges();
      expect(content().contains(document.activeElement)).toBe(true);
    });
  });
});

describe("a popup open from the first render, on the server", () => {
  let errors: unknown[];

  beforeEach(() => {
    errors = [];
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: PLATFORM_ID, useValue: "server" },
        {
          provide: ErrorHandler,
          useValue: { handleError: (error: unknown) => errors.push(error) },
        },
      ],
    });
  });

  it("UioContextMenu does not measure its trigger area there (#374)", () => {
    const fixture = create(ContextMenuHost);
    const area = fixture.nativeElement.querySelector("[uioContextMenuTrigger]") as HTMLElement;
    // The server's elements have no layout: domino has no getBoundingClientRect.
    area.getBoundingClientRect = () => {
      throw new TypeError("area.getBoundingClientRect is not a function");
    };
    setInputs(fixture.componentInstance.menu, { open: true });
    fixture.detectChanges();
    expect(errors).toEqual([]);
    expect(fixture.componentInstance.menu.pointer.anchorPoint).toBeNull();
  });

  it("UioCombobox builds no live regions there (#375)", () => {
    const fixture = create(ComboboxHost);
    setInputs(fixture.componentInstance.combobox, {
      options: [
        { value: "a", label: "Apple" },
        { value: "b", label: "Banana" },
      ],
      label: "Country",
      value: "b",
      open: true,
    });
    fixture.detectChanges();
    expect(errors).toEqual([]);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-part="input"]')?.getAttribute("aria-expanded")).toBe("true");
    expect(host.querySelectorAll("[data-live-announcer]")).toHaveLength(0);
  });
});
