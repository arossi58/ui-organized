import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";
import Tabs from "./Tabs.svelte";

/**
 * The scroll buttons, which only exist for a list wider than its header.
 *
 * jsdom lays nothing out, so every width is 0 and a list always "fits": that is
 * the first case. The overflowing one gives the header and the list the widths
 * a 320px phone gives them, through the three properties core's scroller reads.
 * Where the list scrolls to is geometry, held in the browser by the parity
 * gate's "Tabs at 320px". React pins the same cases in `Tabs.test.tsx`.
 */
const TABS = Array.from({ length: 9 }, (_, i) => ({
  value: `t${i + 1}`,
  label: `Tab ${i + 1}`,
  content: `Panel ${i + 1}`,
}));

let restoreLayout: (() => void) | null = null;

afterEach(() => {
  cleanup();
  restoreLayout?.();
  restoreLayout = null;
  vi.restoreAllMocks();
});

/** A 256px header around a list whose tabs need `content` px. */
function fakeOverflow({ header = 256, content = 600 } = {}) {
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
}

/**
 * Boxes for the list and its tabs, 80px each side by side and moved by the
 * list's `scrollLeft`, for a test that needs the scroller to find a tab out of
 * view. Pair it with `fakeOverflow({ content: 9 * 80 })`.
 */
function fakeTabBoxes() {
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
}

/** Every microtask and effect run out: Svelte's flush, and the `tick` after it. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

async function mount(
  props: { orientation?: "horizontal" | "vertical"; defaultValue?: string } = {},
) {
  // No icon set is registered here, so the chevrons warn once.
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container } = render(Tabs, { props: { tabs: TABS, ...props } });
  await tick();
  return {
    header: container.querySelector<HTMLElement>(".tabs__header")!,
    button: (direction: "start" | "end") =>
      container.querySelector<HTMLButtonElement>(
        `.tabs__scroll-button[data-direction="${direction}"]`,
      )!,
  };
}

describe("Tabs scroll buttons", () => {
  it("frame the list in the header, hidden while the tabs fit", async () => {
    const { header, button } = await mount();
    const parts = [...header.children].map(
      (el) => el.getAttribute("data-direction") ?? el.getAttribute("role"),
    );
    expect(parts).toEqual(["start", "tablist", "end"]);
    expect(header.hasAttribute("data-overflowing")).toBe(false);
    expect(button("start").hidden).toBe(true);
    expect(button("end").hidden).toBe(true);
  });

  it("are for a pointer only: out of the tab order and the accessibility tree", async () => {
    const { button } = await mount();
    for (const direction of ["start", "end"] as const) {
      expect(button(direction).getAttribute("type")).toBe("button");
      expect(button(direction).getAttribute("aria-hidden")).toBe("true");
      expect(button(direction).tabIndex).toBe(-1);
    }
  });

  it("show while the tabs need more room than the header has, each while there is more that way", async () => {
    fakeOverflow();
    const { header, button } = await mount();
    expect(header.hasAttribute("data-overflowing")).toBe(true);
    expect(button("start").hidden).toBe(false);
    expect(button("end").hidden).toBe(false);
    // Scrolled to the start: nothing more that way.
    expect(button("start").disabled).toBe(true);
    expect(button("end").disabled).toBe(false);
  });

  it("stay hidden for tabs that fit the header exactly", async () => {
    fakeOverflow({ content: 256 });
    const { header, button } = await mount();
    expect(header.hasAttribute("data-overflowing")).toBe(false);
    expect(button("end").hidden).toBe(true);
  });

  it("stay hidden for a vertical list, which never scrolls sideways", async () => {
    fakeOverflow();
    const { header, button } = await mount({ orientation: "vertical" });
    expect(header.hasAttribute("data-overflowing")).toBe(false);
    expect(button("start").hidden).toBe(true);
    expect(button("end").hidden).toBe(true);
  });

  it("leave focus where it was when pressed", async () => {
    fakeOverflow();
    const { button } = await mount();
    const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button("end").dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
  });

  it("let the list scroll back to its first tab, past the selected one (#376)", async () => {
    fakeOverflow({ content: 9 * 80 });
    fakeTabBoxes();
    const { header, button } = await mount({ defaultValue: "t8" });
    await settle();
    const list = header.querySelector<HTMLElement>(".tabs__list")!;
    // The eighth tab, 560 to 640 along a 208px window, brought into view on mount.
    expect(list.scrollLeft).toBe(640 - 208);
    const scrollTo = async (left: number) => {
      list.scrollLeft = left;
      list.dispatchEvent(new Event("scroll"));
      await settle();
    };
    // Reaching the start changes which buttons are enabled. That used to bring
    // the selected tab back into view, so the list jumped away from the start.
    await scrollTo(100);
    await scrollTo(0);
    expect(button("start").disabled).toBe(true);
    expect(list.scrollLeft).toBe(0);
  });
});
