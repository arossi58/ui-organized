import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  UioPopover,
  UioPopoverClose,
  UioPopoverDescription,
  UioPopoverTitle,
  UioPopoverTrigger,
} from "./popover.js";

/**
 * Focus, dismissal and the sticky placement — the parts of a popover a rendered
 * tree cannot show.
 */
@Component({
  standalone: true,
  imports: [UioPopover, UioPopoverTrigger, UioPopoverTitle, UioPopoverDescription, UioPopoverClose],
  template: `
    <button uioPopoverTrigger [popover]="popover">Open</button>
    <uio-popover #popover="uioPopover">
      <h2 uioPopoverTitle>Title</h2>
      <div uioPopoverDescription>Description</div>
      <button uioPopoverClose>Close</button>
    </uio-popover>
  `,
})
class Host {
  @ViewChild("popover", { static: true }) popover!: UioPopover;
}

describe("UioPopover", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    const content = () =>
      document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="content"]')!;
    return { fixture, trigger, content, popover: fixture.componentInstance.popover };
  };

  it("moves focus inside on open and gives it back on close", () => {
    const { fixture, trigger, content } = render();
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    expect(content().contains(document.activeElement)).toBe(true);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(document.activeElement).toBe(trigger);
    fixture.destroy();
  });

  it("closes on a pointer outside it", () => {
    const { fixture, trigger, content } = render();
    trigger.click();
    fixture.detectChanges();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("does not dismiss itself when the pointer lands on its own trigger", () => {
    // Without the trigger being treated as "inside", the outside handler closes
    // the popover on pointerdown and the trigger's own click re-opens it — so
    // clicking the trigger of an open popover would never close it.
    const { fixture, trigger, content } = render();
    trigger.click();
    fixture.detectChanges();
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    trigger.click();
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("reports no placement until it has been opened, and keeps it afterwards", () => {
    // The overlay is attached while closed, so the CDK has already positioned
    // it — but Ark puts `data-placement` on a trigger only once its popup has
    // been shown, and leaves it there when it closes again.
    const { fixture, trigger, content } = render();
    expect(trigger.hasAttribute("data-placement")).toBe(false);

    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute("data-placement")).toBeTruthy();
    const placement = trigger.getAttribute("data-placement");

    trigger.click();
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(trigger.getAttribute("data-placement")).toBe(placement);
    fixture.destroy();
  });

  it("traps focus only when it is asked to be modal", () => {
    const { fixture, trigger, popover } = render();
    trigger.click();
    fixture.detectChanges();
    expect(document.querySelectorAll(".cdk-focus-trap-anchor").length).toBe(0);
    trigger.click();
    fixture.detectChanges();

    (popover as unknown as Record<string, unknown>)["modal"] = signal(true);
    trigger.click();
    fixture.detectChanges();
    expect(document.querySelectorAll(".cdk-focus-trap-anchor").length).toBe(2);
    fixture.destroy();
  });

  it("closes from its own close button", () => {
    const { fixture, trigger, content } = render();
    trigger.click();
    fixture.detectChanges();
    content().querySelector<HTMLElement>('[data-part="close-trigger"]')!.click();
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });
});

/**
 * The close control is named by its content (WCAG 2.5.3, Label in Name).
 *
 * It carried Ark's `aria-label="close"`, which *replaces* the name its text
 * gives it: "Done" answered only to "close", so a voice-control user saying the
 * word on the button reached nothing. The fixture above says "Close", the one
 * text that label happens to contain, and so did the parity gate's. The other
 * three libraries pin the same cases in their own Popover tests.
 */
@Component({
  standalone: true,
  imports: [UioPopover, UioPopoverClose],
  template: `
    <uio-popover>
      @switch (shape) {
        @case ("text") {
          <button uioPopoverClose>Done</button>
        }
        @case ("icon") {
          <button uioPopoverClose><svg aria-hidden="true"></svg></button>
        }
        @case ("hidden") {
          <button uioPopoverClose><span aria-hidden="true">×</span></button>
        }
        @default {
          <button uioPopoverClose></button>
        }
      }
    </uio-popover>
  `,
})
class CloseHost {
  shape: "text" | "icon" | "hidden" | "empty" = "text";
}

/** Outside any control-flow block, so the query resolves before the first render. */
@Component({
  standalone: true,
  imports: [UioPopover, UioPopoverClose],
  template: `
    <uio-popover>
      <button uioPopoverClose>Done</button>
    </uio-popover>
  `,
})
class LabelledCloseHost {
  @ViewChild(UioPopoverClose, { static: true }) close!: UioPopoverClose;
}

describe("UioPopoverClose name", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = async (shape: CloseHost["shape"]) => {
    const fixture = TestBed.createComponent(CloseHost);
    fixture.componentInstance.shape = shape;
    fixture.detectChanges();
    await fixture.whenStable();
    const close = document.querySelector<HTMLElement>(
      '[data-scope="popover"][data-part="close-trigger"]',
    )!;
    return { fixture, close };
  };

  it("is its own text, with no label to replace it", async () => {
    const { fixture, close } = await render("text");
    expect(close.textContent).toBe("Done");
    expect(close.hasAttribute("aria-label")).toBe(false);
    fixture.destroy();
  });

  it("is 'Close' when it shows no text, an icon alone", async () => {
    const { fixture, close } = await render("icon");
    expect(close.getAttribute("aria-label")).toBe("Close");
    fixture.destroy();
  });

  it("is 'Close' when its only text is hidden from assistive technology", async () => {
    const { fixture, close } = await render("hidden");
    expect(close.getAttribute("aria-label")).toBe("Close");
    fixture.destroy();
  });

  it("is the caller's own label when given one", () => {
    const fixture = TestBed.createComponent(LabelledCloseHost);
    // JIT never registers initializer-based inputs, so the alias is stood in
    // for the way the rest of this package's specs do it. See `select.spec.ts`.
    (fixture.componentInstance.close as unknown as Record<string, unknown>)["ariaLabel"] =
      signal("Dismiss tips");
    fixture.detectChanges();
    const close = document.querySelector('[data-scope="popover"][data-part="close-trigger"]')!;
    expect(close.getAttribute("aria-label")).toBe("Dismiss tips");
    fixture.destroy();
  });

  it("follows its text when the text arrives after mount", async () => {
    const { fixture, close } = await render("empty");
    expect(close.getAttribute("aria-label")).toBe("Close");
    close.append("Done");
    // A MutationObserver reports on a microtask; the signal it sets schedules
    // the host binding.
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    expect(close.hasAttribute("aria-label")).toBe(false);
    fixture.destroy();
  });
});
