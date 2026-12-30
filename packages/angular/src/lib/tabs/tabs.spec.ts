import {
  Component,
  TemplateRef,
  ViewChild,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioTabs, type TabItem } from "./tabs.js";

/**
 * The keyboard, which is the whole of a tab strip that a DOM diff cannot reach.
 *
 * The browser parity gate presses one arrow key, because that is the cheapest
 * way to make the focused state exist at all. Everything after it is here: the
 * wrap past a disabled tab, Home and End, the orientation split, and the blur
 * rule that decides whether the strip still reports focus.
 *
 * Tabs is also the one component in this library whose highlight *is* real DOM
 * focus rather than `aria-activedescendant`, so these assert on
 * `document.activeElement` and not only on attributes — an implementation that
 * moved `data-focus` without moving focus would satisfy the gate and strand
 * every keyboard user on the first tab.
 *
 * `tabs` is assigned onto the instance rather than bound: JIT does not register
 * initializer-based inputs, and `useDefineForClassFields: false` leaves every
 * one of them a plain property a spec can replace with a writable signal. The
 * parity harness covers real binding, against the built package.
 */
const TABS: TabItem[] = [
  { value: "one", label: "One", content: "First" },
  { value: "two", label: "Two", content: "Second" },
  { value: "three", label: "Three", content: "Third", disabled: true },
];

@Component({
  standalone: true,
  imports: [UioTabs],
  template: `<div uioTabs></div>`,
})
class Host {
  @ViewChild(UioTabs, { static: true }) tabs!: UioTabs;
}

describe("UioTabs", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = (
    tabs: TabItem[] = TABS,
    orientation: "horizontal" | "vertical" = "horizontal",
  ) => {
    const fixture = TestBed.createComponent(Host);
    const instance = fixture.componentInstance.tabs as unknown as Record<string, unknown>;
    // Before the first pass, so the triggers are rendered from them.
    instance["tabs"] = signal(tabs);
    instance["orientation"] = signal(orientation);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const root = host.querySelector<HTMLElement>('[data-part="root"]')!;
    const list = host.querySelector<HTMLElement>('[data-part="list"]')!;
    const triggers = () => [...host.querySelectorAll<HTMLElement>('[data-part="trigger"]')];
    const panels = () => [...host.querySelectorAll<HTMLElement>('[data-part="content"]')];
    const press = (key: string) => {
      list.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, host, root, list, triggers, panels, press };
  };

  it("marks the selected tab as focused before anything has focus", () => {
    // Zag seeds `focusedValue` from the selection, so the selected trigger
    // reports `data-focus` on first paint while the root and the list report
    // none — focus is not actually in there yet. Reading `data-focus` as "has
    // DOM focus" passes every interactive test and fails this one.
    const { root, list, triggers } = render();
    expect(triggers()[0]!.hasAttribute("data-focus")).toBe(true);
    expect(root.hasAttribute("data-focus")).toBe(false);
    expect(list.hasAttribute("data-focus")).toBe(false);
  });

  it("moves real focus with the arrows and selects what it lands on", () => {
    const { fixture, triggers, panels, press } = render();
    triggers()[0]!.focus();
    fixture.detectChanges();

    press("ArrowRight");
    expect(document.activeElement).toBe(triggers()[1]);
    // Zag's default activation mode is automatic: arriving selects.
    expect(triggers()[1]!.hasAttribute("data-selected")).toBe(true);
    expect(panels()[1]!.hasAttribute("hidden")).toBe(false);
    expect(panels()[0]!.hasAttribute("hidden")).toBe(true);
    fixture.destroy();
  });

  it("wraps past the disabled tab rather than landing on it", () => {
    // The third tab is disabled. Landing on it looks like nothing happened,
    // which is why this is the arithmetic worth asserting rather than the
    // ordinary next-tab case.
    const { fixture, triggers, press } = render();
    triggers()[1]!.focus();
    fixture.detectChanges();
    press("ArrowRight");
    expect(document.activeElement).toBe(triggers()[0]);
    expect(triggers()[0]!.hasAttribute("data-selected")).toBe(true);

    press("ArrowLeft");
    // Backwards wraps the same way, over the disabled tab at the far end.
    expect(document.activeElement).toBe(triggers()[1]);
    fixture.destroy();
  });

  it("jumps to the ends with Home and End, skipping a disabled end", () => {
    const { fixture, triggers, press } = render();
    triggers()[0]!.focus();
    fixture.detectChanges();

    press("End");
    // Not the third: End means "the last one a user can actually use".
    expect(document.activeElement).toBe(triggers()[1]);
    press("Home");
    expect(document.activeElement).toBe(triggers()[0]);
    fixture.destroy();
  });

  it("takes up and down instead of left and right when vertical", () => {
    const { fixture, triggers, press } = render(TABS, "vertical");
    triggers()[0]!.focus();
    fixture.detectChanges();

    // Left and right belong to the page in a vertical strip, and swallowing them
    // would break text selection and horizontal scrolling around it.
    press("ArrowRight");
    expect(document.activeElement).toBe(triggers()[0]);

    press("ArrowDown");
    expect(document.activeElement).toBe(triggers()[1]);
    fixture.destroy();
  });

  it("keeps the strip focused while moving between triggers", () => {
    /**
     * The `relatedTarget` test. A blur fires on the old trigger *before* focus
     * lands on the new one, so clearing unconditionally would drop `data-focus`
     * off the root and the list for a tick — long enough for anything reading
     * the DOM straight after the keypress to see a strip nobody is in.
     */
    const { fixture, root, list, triggers, press } = render();
    triggers()[0]!.focus();
    fixture.detectChanges();
    expect(root.hasAttribute("data-focus")).toBe(true);

    press("ArrowRight");
    expect(root.hasAttribute("data-focus")).toBe(true);
    expect(list.hasAttribute("data-focus")).toBe(true);
    expect(triggers()[1]!.hasAttribute("data-focus")).toBe(true);
    expect(triggers()[0]!.hasAttribute("data-focus")).toBe(false);
    fixture.destroy();
  });

  it("forgets the focused tab once focus leaves the strip entirely", () => {
    const { fixture, root, triggers } = render();
    triggers()[0]!.focus();
    fixture.detectChanges();

    triggers()[0]!.blur();
    fixture.detectChanges();
    expect(root.hasAttribute("data-focus")).toBe(false);
    // No tab reports focus either — Zag clears the focused value, so the strip
    // stops claiming a tab the user has left.
    expect(triggers().some((trigger) => trigger.hasAttribute("data-focus"))).toBe(false);
    fixture.destroy();
  });

  it("stops being a tab stop once the selected panel holds something focusable", () => {
    /**
     * The APG's rule, and Zag's `syncTabIndex`: a panel of text has to be
     * reachable by Tab or its content is unreachable to a keyboard, while a panel
     * that already contains a button is reachable through it — and leaving
     * `tabindex="0"` on that one costs the user an extra, empty stop.
     *
     * Both libraries decide this *after* render because both have to look at the
     * panel. Asserting it here is also what proves the render hook runs at all;
     * without one this silently degrades to Angular emitting Ark's pre-`raf`
     * markup forever.
     */
    const { fixture, panels, triggers, press } = render();
    panels()[1]!.appendChild(document.createElement("button"));
    triggers()[0]!.focus();
    fixture.detectChanges();

    press("ArrowRight");
    expect(panels()[1]!.hasAttribute("tabindex")).toBe(false);
    // The panels nobody selected keep theirs, exactly as Zag leaves them.
    expect(panels()[0]!.getAttribute("tabindex")).toBe("0");
    fixture.destroy();
  });

  it("does nothing at all when every tab is disabled", () => {
    // `moveHighlight` answers -1 here, and the handler has to leave focus where
    // it was rather than throw or land on something unusable.
    const { fixture, press } = render([
      { value: "one", label: "One", disabled: true },
      { value: "two", label: "Two", disabled: true },
    ]);
    const before = document.activeElement;
    expect(() => press("ArrowRight")).not.toThrow();
    expect(document.activeElement).toBe(before);
    fixture.destroy();
  });
});

/** A label as a template: the Angular way to hand Tabs markup for a trigger. */
@Component({
  standalone: true,
  imports: [UioTabs],
  template: `
    <ng-template #rich
      ><span class="rich"><i class="mark"></i>Rich</span></ng-template
    >
    <div uioTabs></div>
  `,
})
class TemplateLabelHost {
  @ViewChild(UioTabs, { static: true }) tabs!: UioTabs;
  @ViewChild("rich", { static: true }) rich!: TemplateRef<unknown>;
}

describe("UioTabs labels", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  it("renders a template label inside the trigger, and a string label as text", () => {
    const fixture = TestBed.createComponent(TemplateLabelHost);
    const { tabs, rich } = fixture.componentInstance;
    (tabs as unknown as Record<string, unknown>)["tabs"] = signal<TabItem[]>([
      { value: "one", label: rich, content: "First", count: 3 },
      { value: "two", label: "Plain", content: "Second" },
    ]);
    fixture.detectChanges();

    const [first, second] = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
        '[data-part="trigger"]',
      ),
    ];
    const label = first!.querySelector(".rich");
    expect(label).not.toBeNull();
    expect(label!.querySelector(".mark")).not.toBeNull();
    expect(label!.textContent).toBe("Rich");
    // The count still follows the label.
    expect(label!.nextElementSibling?.textContent?.trim()).toBe("3");

    // A string is unchanged: text, and no element around it.
    expect(second!.textContent?.trim()).toBe("Plain");
    expect(second!.childElementCount).toBe(0);
  });
});

/**
 * The scroll buttons, which only exist for a list wider than its header.
 *
 * jsdom lays nothing out, so every width is 0 and a list always "fits": that is
 * the first case. The overflowing one gives the header and the list the widths
 * a 320px phone gives them, through the three properties core's scroller reads.
 * Where the list scrolls to is geometry, held in the browser by the parity
 * gate's "Tabs at 320px".
 */
describe("UioTabs scroll buttons", () => {
  const MANY: TabItem[] = Array.from({ length: 9 }, (_, i) => ({
    value: `t${i + 1}`,
    label: `Tab ${i + 1}`,
    content: `Panel ${i + 1}`,
  }));
  let restoreLayout: (() => void) | null = null;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    restoreLayout?.();
    restoreLayout = null;
  });

  /** A 256px header around a list whose tabs need `content` px. */
  const fakeOverflow = ({ header = 256, content = 600 } = {}) => {
    const widths: Record<string, (el: HTMLElement) => number> = {
      clientWidth: (el) =>
        el.classList.contains("tabs__header")
          ? header
          : el.classList.contains("tabs__list")
            ? header - 48
            : 0,
      offsetWidth: (el) => (el.classList.contains("tabs__list") ? header - 48 : 0),
      scrollWidth: (el) => (el.classList.contains("tabs__list") ? content : 0),
    };
    const saved = Object.keys(widths).map(
      (name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
    );
    for (const [name, read] of Object.entries(widths)) {
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get(this: HTMLElement) {
          return read(this);
        },
      });
    }
    restoreLayout = () => {
      for (const [name, descriptor] of saved) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
        else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
      }
    };
  };

  /**
   * Boxes for the list and its tabs, 80px each side by side and moved by the
   * list's `scrollLeft`, for a test that needs the scroller to find a tab out of
   * view. Pair it with `fakeOverflow({ content: 9 * 80 })`.
   */
  const fakeTabBoxes = () => {
    const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "getBoundingClientRect");
    const box = (left: number, width: number) =>
      ({
        left,
        right: left + width,
        x: left,
        width,
        top: 0,
        bottom: 40,
        y: 0,
        height: 40,
      }) as DOMRect;
    Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
      configurable: true,
      value(this: HTMLElement) {
        if (this.classList.contains("tabs__list")) return box(24, this.clientWidth);
        const list = this.parentElement;
        if (this.classList.contains("tabs__tab") && list) {
          const index = [...list.children].indexOf(this);
          return box(24 + index * 80 - list.scrollLeft, 80);
        }
        return box(0, 0);
      },
    });
    const restoreWidths = restoreLayout;
    restoreLayout = () => {
      restoreWidths?.();
      if (saved) Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", saved);
    };
  };

  /** Rendered, and the render hooks that create the scroller run. */
  const render = async (orientation: "horizontal" | "vertical" = "horizontal", value?: string) => {
    const fixture = TestBed.createComponent(Host);
    const instance = fixture.componentInstance.tabs as unknown as Record<string, unknown>;
    instance["tabs"] = signal(MANY);
    instance["orientation"] = signal(orientation);
    if (value !== undefined) instance["value"] = signal(value);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      header: host.querySelector<HTMLElement>(".tabs__header")!,
      button: (direction: "start" | "end") =>
        host.querySelector<HTMLButtonElement>(
          `.tabs__scroll-button[data-direction="${direction}"]`,
        )!,
    };
  };

  it("frame the list in the header, hidden while the tabs fit", async () => {
    const { fixture, header, button } = await render();
    const parts = [...header.children].map(
      (el) => el.getAttribute("data-direction") ?? el.getAttribute("role"),
    );
    expect(parts).toEqual(["start", "tablist", "end"]);
    expect(header.hasAttribute("data-overflowing")).toBe(false);
    expect(button("start").hidden).toBe(true);
    expect(button("end").hidden).toBe(true);
    fixture.destroy();
  });

  it("are for a pointer only: out of the tab order and the accessibility tree", async () => {
    const { fixture, button } = await render();
    for (const direction of ["start", "end"] as const) {
      expect(button(direction).getAttribute("type")).toBe("button");
      expect(button(direction).getAttribute("aria-hidden")).toBe("true");
      expect(button(direction).tabIndex).toBe(-1);
    }
    fixture.destroy();
  });

  it("show while the tabs need more room than the header has, each while there is more that way", async () => {
    fakeOverflow();
    const { fixture, header, button } = await render();
    expect(header.hasAttribute("data-overflowing")).toBe(true);
    expect(button("start").hidden).toBe(false);
    expect(button("end").hidden).toBe(false);
    // Scrolled to the start: nothing more that way.
    expect(button("start").disabled).toBe(true);
    expect(button("end").disabled).toBe(false);
    fixture.destroy();
  });

  it("stay hidden for tabs that fit the header exactly", async () => {
    fakeOverflow({ content: 256 });
    const { fixture, header, button } = await render();
    expect(header.hasAttribute("data-overflowing")).toBe(false);
    expect(button("end").hidden).toBe(true);
    fixture.destroy();
  });

  it("stay hidden for a vertical list, which never scrolls sideways", async () => {
    fakeOverflow();
    const { fixture, header, button } = await render("vertical");
    expect(header.hasAttribute("data-overflowing")).toBe(false);
    expect(button("start").hidden).toBe(true);
    expect(button("end").hidden).toBe(true);
    fixture.destroy();
  });

  it("leave focus where it was when pressed", async () => {
    fakeOverflow();
    const { fixture, button } = await render();
    const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button("end").dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    fixture.destroy();
  });

  it("let the list scroll back to its first tab, past the selected one (#376)", async () => {
    fakeOverflow({ content: 9 * 80 });
    fakeTabBoxes();
    const { fixture, header, button } = await render("horizontal", "t8");
    await fixture.whenStable();
    const list = header.querySelector<HTMLElement>(".tabs__list")!;
    // The eighth tab, 560 to 640 along a 208px window, brought into view on mount.
    expect(list.scrollLeft).toBe(640 - 208);
    const scrollTo = async (left: number) => {
      list.scrollLeft = left;
      list.dispatchEvent(new Event("scroll"));
      await fixture.whenStable();
    };
    // Reaching the start changes which buttons are enabled. That used to bring
    // the selected tab back into view, so the list jumped away from the start.
    await scrollTo(100);
    await scrollTo(0);
    expect(button("start").disabled).toBe(true);
    expect(list.scrollLeft).toBe(0);
    fixture.destroy();
  });
});
