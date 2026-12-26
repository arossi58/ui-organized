// @vitest-environment jsdom
/**
 * The scroll buttons, which only exist for a list wider than its header.
 *
 * jsdom lays nothing out, so every width is 0 and a list always "fits": that is
 * the first case. The overflowing one gives the header and the list the widths
 * a 320px phone gives them, through the three properties core's scroller reads.
 * Where the list scrolls to, and that it never takes the page with it, is
 * geometry, held in the browser by the parity gate's "Tabs at 320px".
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { Tabs } from "./Tabs.js";
import { registerIconSet } from "../../icons/registry.js";

const TABS = Array.from({ length: 9 }, (_, i) => ({
  value: `t${i + 1}`,
  label: `Tab ${i + 1}`,
  content: `Panel ${i + 1}`,
}));

let container: HTMLDivElement;
let root: Root;
let restoreLayout: (() => void) | null = null;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // The chevrons are icons; without a registered set every render warns.
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  restoreLayout?.();
  restoreLayout = null;
});

/**
 * Rendered, and then a frame later: zag syncs the tab strip in an animation
 * frame after it mounts, and that update belongs inside `act` too.
 */
async function mount(node: React.ReactNode): Promise<HTMLDivElement> {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root.render(node);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  return container;
}

/** A 256px header around a list whose tabs need 600px, as on a 320px phone. */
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

const header = (dom: HTMLElement) => dom.querySelector<HTMLElement>(".tabs__header")!;
const button = (dom: HTMLElement, direction: "start" | "end") =>
  dom.querySelector<HTMLButtonElement>(`.tabs__scroll-button[data-direction="${direction}"]`)!;

describe("Tabs scroll buttons", () => {
  it("frame the list in the header, hidden while the tabs fit", async () => {
    const dom = await mount(<Tabs tabs={TABS} />);
    const parts = [...header(dom).children].map(
      (el) => el.getAttribute("data-direction") ?? el.getAttribute("role"),
    );
    expect(parts).toEqual(["start", "tablist", "end"]);
    expect(header(dom).hasAttribute("data-overflowing")).toBe(false);
    expect(button(dom, "start").hidden).toBe(true);
    expect(button(dom, "end").hidden).toBe(true);
  });

  it("are for a pointer only: out of the tab order and the accessibility tree", async () => {
    const dom = await mount(<Tabs tabs={TABS} />);
    for (const direction of ["start", "end"] as const) {
      const el = button(dom, direction);
      expect(el.getAttribute("type")).toBe("button");
      expect(el.getAttribute("aria-hidden")).toBe("true");
      expect(el.tabIndex).toBe(-1);
    }
  });

  it("show while the tabs need more room than the header has, each while there is more that way", async () => {
    fakeOverflow();
    const dom = await mount(<Tabs tabs={TABS} />);
    expect(header(dom).hasAttribute("data-overflowing")).toBe(true);
    expect(button(dom, "start").hidden).toBe(false);
    expect(button(dom, "end").hidden).toBe(false);
    // Scrolled to the start: nothing more that way.
    expect(button(dom, "start").disabled).toBe(true);
    expect(button(dom, "end").disabled).toBe(false);
  });

  it("stay hidden for tabs that fit the header exactly", async () => {
    fakeOverflow({ content: 256 });
    const dom = await mount(<Tabs tabs={TABS} />);
    expect(header(dom).hasAttribute("data-overflowing")).toBe(false);
    expect(button(dom, "end").hidden).toBe(true);
  });

  it("stay hidden for a vertical list, which never scrolls sideways", async () => {
    fakeOverflow();
    const dom = await mount(<Tabs tabs={TABS} orientation="vertical" />);
    expect(header(dom).hasAttribute("data-overflowing")).toBe(false);
    expect(button(dom, "start").hidden).toBe(true);
    expect(button(dom, "end").hidden).toBe(true);
  });

  it("leave focus where it was when pressed", async () => {
    fakeOverflow();
    const dom = await mount(<Tabs tabs={TABS} />);
    const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button(dom, "end").dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
  });
});
