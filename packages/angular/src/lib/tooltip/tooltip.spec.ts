import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { UioTooltip } from "./tooltip.js";

/**
 * The delays, the focus rule and the describing reference, none of which a
 * rendered tree shows.
 *
 * A tooltip's whole behaviour is timing, and it is zag's (1.49.2), which the
 * other three libraries run through Ark: 400ms to open on hover, 150ms to close,
 * at once on keyboard focus, never on the focus a press gives. The parity gate
 * can prove the popup eventually appears; only a fake clock can prove *when*.
 */
@Component({
  standalone: true,
  imports: [UioTooltip],
  template: `<button uioTooltip>Hover me</button>`,
})
class Host {
  @ViewChild(UioTooltip, { static: true }) tooltip!: UioTooltip;
}

@Component({
  standalone: true,
  imports: [UioTooltip],
  template: `
    <div class="scroller" style="overflow: auto">
      <button uioTooltip>Bold</button>
      <button uioTooltip>Italic</button>
    </div>
    <div class="elsewhere" style="overflow: auto"></div>
  `,
})
class Toolbar {}

type Writable = Record<string, unknown>;

const contents = () =>
  [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [data-part="content"]')];

const pointer = (target: Element, type: string, init: PointerEventInit = {}) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", ...init }));

/** What a Tab press leaves behind: keyboard modality, then focus. */
const tabTo = (target: HTMLElement) => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
  target.focus();
};

describe("UioTooltip", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    (document.activeElement as HTMLElement | null)?.blur();
    document.documentElement.removeAttribute("data-focus-modality");
  });

  const render = (setup: (tooltip: Writable) => void = () => {}) => {
    const fixture = TestBed.createComponent(Host);
    const tooltip = fixture.componentInstance.tooltip as unknown as Writable;
    // `content` is initializer-based and JIT binds none of those; the parity
    // harness covers real binding against the built package.
    tooltip["content"] = signal("Copy");
    setup(tooltip);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    const content = () => contents()[0]!;
    return { fixture, trigger, content };
  };

  const step = (fixture: ComponentFixture<unknown>, ms = 0) => {
    if (ms) vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };

  it("waits 400ms before opening on hover, and closes 150ms after the pointer leaves", () => {
    const { fixture, trigger, content } = render();
    pointer(trigger, "pointermove");
    step(fixture, 399);
    // Still shut: a pointer crossing a toolbar must not light up every control
    // it passes.
    expect(content().getAttribute("data-state")).toBe("closed");

    step(fixture, 1);
    expect(content().getAttribute("data-state")).toBe("open");
    expect(content().textContent).toBe("Copy");

    pointer(trigger, "pointerleave");
    step(fixture, 149);
    expect(content().getAttribute("data-state")).toBe("open");
    step(fixture, 1);
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("stays open when the pointer comes back during the close delay", () => {
    const { fixture, trigger, content } = render();
    pointer(trigger, "pointermove");
    step(fixture, 400);
    pointer(trigger, "pointerleave");
    step(fixture, 100);
    pointer(trigger, "pointermove");
    step(fixture, 500);
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("opens at once on keyboard focus", () => {
    // A keyboard user has already committed to the control; making them wait
    // for its only label is the wrong trade.
    const { fixture, trigger, content } = render();
    tabTo(trigger);
    step(fixture);
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("does not open on the focus a press gives, so it stays closed after the press (#294)", () => {
    const { fixture, trigger, content } = render();
    pointer(trigger, "pointermove");
    step(fixture, 400);
    expect(content().getAttribute("data-state")).toBe("open");

    // A press closes it and then focuses the button. That focus is not
    // visible focus, so it must not reopen what the press just closed.
    pointer(trigger, "pointerdown");
    trigger.focus();
    pointer(trigger, "pointerup");
    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    step(fixture);
    expect(content().getAttribute("data-state")).toBe("closed");

    // Nor does the pointer moving on over the trigger, until it has left.
    pointer(trigger, "pointermove", { clientX: 5 });
    step(fixture, 2000);
    expect(content().getAttribute("data-state")).toBe("closed");

    pointer(trigger, "pointerleave");
    pointer(trigger, "pointermove");
    step(fixture, 400);
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("never opens on touch (#294)", () => {
    const { fixture, trigger, content } = render();
    pointer(trigger, "pointerover", { pointerType: "touch" });
    pointer(trigger, "pointermove", { pointerType: "touch" });
    pointer(trigger, "pointerdown", { pointerType: "touch" });
    trigger.focus();
    step(fixture, 2000);
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("closes when the focused control is clicked, which Enter and Space do too", () => {
    const { fixture, trigger, content } = render();
    tabTo(trigger);
    step(fixture);
    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    step(fixture);
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("names the trigger only while it is showing", () => {
    const { fixture, trigger, content } = render();
    expect(trigger.hasAttribute("aria-describedby")).toBe(false);
    tabTo(trigger);
    step(fixture);
    expect(trigger.getAttribute("aria-describedby")).toBe(content().id);

    trigger.blur();
    step(fixture);
    // A reference to a hidden element is worse than none: it is announced.
    expect(trigger.hasAttribute("aria-describedby")).toBe(false);
    fixture.destroy();
  });

  it("closes on Escape", () => {
    const { fixture, trigger, content } = render();
    tabTo(trigger);
    step(fixture);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    step(fixture);
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("never takes pointer events, even open", () => {
    // A tooltip that swallowed the pointer would sit over the control it
    // describes and close itself the moment it appeared.
    const { fixture, trigger, content } = render();
    tabTo(trigger);
    step(fixture);
    expect(content().closest<HTMLElement>(".cdk-overlay-pane")!.style.pointerEvents).toBe("none");
    fixture.destroy();
  });

  it("carries the trigger class by default, and drops it when told to", () => {
    expect(render().trigger.classList).toContain("tooltip__trigger");

    // Assigned before the first pass, as `content` is in `render`.
    const triggerClass = signal(false);
    const { fixture, trigger } = render((tooltip) => (tooltip["triggerClass"] = triggerClass));
    expect(trigger.classList).not.toContain("tooltip__trigger");
    // Still the trigger: only the styling hook is gone.
    expect(trigger.getAttribute("data-scope")).toBe("tooltip");
    expect(trigger.getAttribute("data-part")).toBe("trigger");

    triggerClass.set(true);
    fixture.detectChanges();
    expect(trigger.classList).toContain("tooltip__trigger");
  });

  describe("disabled (#295)", () => {
    it("attaches nothing at all", () => {
      const { fixture } = render((tooltip) => (tooltip["disabled"] = signal(true)));
      expect(contents()).toHaveLength(0);
      fixture.destroy();
    });

    it("attaches and opens once it is enabled", () => {
      const disabled = signal(true);
      const { fixture, trigger } = render((tooltip) => (tooltip["disabled"] = disabled));
      disabled.set(false);
      step(fixture);
      pointer(trigger, "pointermove");
      step(fixture, 400);
      expect(contents()).toHaveLength(1);
      expect(contents()[0]!.getAttribute("data-state")).toBe("open");
      fixture.destroy();
    });

    it("closes and detaches when disabled while showing, taking aria-describedby with it", () => {
      const disabled = signal(false);
      const { fixture, trigger } = render((tooltip) => (tooltip["disabled"] = disabled));
      pointer(trigger, "pointermove");
      step(fixture, 400);
      expect(trigger.hasAttribute("aria-describedby")).toBe(true);

      disabled.set(true);
      step(fixture);
      expect(contents()).toHaveLength(0);
      expect(trigger.hasAttribute("aria-describedby")).toBe(false);
      expect(trigger.hasAttribute("data-expanded")).toBe(false);

      // And nothing reopens it while it stays disabled.
      pointer(trigger, "pointerleave");
      pointer(trigger, "pointermove");
      step(fixture, 2000);
      expect(contents()).toHaveLength(0);
      fixture.destroy();
    });
  });

  describe("between triggers (#296)", () => {
    const renderToolbar = () => {
      // No content: these are about which surface shows, not what it says.
      const fixture = TestBed.createComponent(Toolbar);
      fixture.detectChanges();
      const [bold, italic] = [...fixture.nativeElement.querySelectorAll("button")] as HTMLButtonElement[];
      const state = () => contents().map((el) => el.getAttribute("data-state"));
      return { fixture, bold: bold!, italic: italic!, state };
    };

    it("switches at once, and shows one tooltip at a time", () => {
      const { fixture, bold, italic, state } = renderToolbar();
      pointer(bold, "pointermove");
      step(fixture, 400);
      expect(state()).toEqual(["open", "closed"]);

      pointer(bold, "pointerleave");
      pointer(italic, "pointermove");
      step(fixture);
      // No open delay for the second, and no close delay for the first.
      expect(state()).toEqual(["closed", "open"]);
      expect(contents().map((el) => el.hasAttribute("data-instant"))).toEqual([true, true]);
      fixture.destroy();
    });

    it("waits the full delay again once nothing is showing", () => {
      const { fixture, bold, italic, state } = renderToolbar();
      pointer(bold, "pointermove");
      step(fixture, 400);
      pointer(bold, "pointerleave");
      step(fixture, 150);
      expect(state()).toEqual(["closed", "closed"]);

      pointer(italic, "pointermove");
      step(fixture, 399);
      expect(state()).toEqual(["closed", "closed"]);
      step(fixture, 1);
      expect(state()).toEqual(["closed", "open"]);
      expect(contents().some((el) => el.hasAttribute("data-instant"))).toBe(false);
      fixture.destroy();
    });

    it("closes when something holding the trigger scrolls, and not for another scroller", () => {
      const { fixture, bold, state } = renderToolbar();
      pointer(bold, "pointermove");
      step(fixture, 400);

      fixture.nativeElement.querySelector(".elsewhere").dispatchEvent(new Event("scroll"));
      step(fixture);
      expect(state()).toEqual(["open", "closed"]);

      // Scroll does not bubble; the tooltip hears it by capturing.
      fixture.nativeElement.querySelector(".scroller").dispatchEvent(new Event("scroll"));
      step(fixture);
      expect(state()).toEqual(["closed", "closed"]);
      fixture.destroy();
    });

    it("closes when the page scrolls", () => {
      const { fixture, bold, state } = renderToolbar();
      tabTo(bold);
      step(fixture);
      expect(state()).toEqual(["open", "closed"]);
      document.dispatchEvent(new Event("scroll"));
      step(fixture);
      expect(state()).toEqual(["closed", "closed"]);
      fixture.destroy();
    });
  });
});
