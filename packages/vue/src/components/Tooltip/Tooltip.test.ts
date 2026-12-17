// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach, beforeAll, afterAll, vi } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import Tooltip from "./Tooltip.vue";

/**
 * The trigger, which the parity gate does not render projected: its scenarios
 * pass props, never slots. By default it is the Tooltip's own button around
 * the slot; with `as-child` it is the slot's own root element, for a trigger
 * that is already a link or a button, or that must not be focusable.
 */
// An open tooltip is positioned by floating-ui, which watches sizes. jsdom
// has no ResizeObserver.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterAll(() => vi.unstubAllGlobals());

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
});

function mount(
  asChild: boolean | undefined,
  child = () => h("a", { href: "#vinny", class: "mine" }, "Vinny"),
) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () => h(Tooltip, { content: "Vinny Rossi", delay: 0, closeDelay: 0, asChild }, child),
  });
  app.mount(host);
  mounted.push({ app, host });
  return host;
}

const trigger = (host: Element) => host.querySelector<HTMLElement>('[data-part="trigger"]')!;
const popup = () => document.querySelector<HTMLElement>(".tooltip__popup")!;
const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
};
/** A mouse moving onto the element, as zag's tooltip listens for it. */
const hover = (el: Element) =>
  el.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, cancelable: true }));
/** Focus from the keyboard: zag opens on focus only when it would show a focus ring. */
const focusByKey = (el: HTMLElement) => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
  el.focus();
};

describe("Tooltip as-child", () => {
  it("makes the slot's own element the trigger, with no button around it", () => {
    const host = mount(true);
    expect(host.querySelector("button")).toBeNull();
    expect(host.querySelector(".tooltip__trigger")).toBeNull();
    const link = trigger(host);
    expect(host.firstElementChild).toBe(link);
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("#vinny");
    expect([...link.classList]).toEqual(["mine"]);
    expect(link.getAttribute("data-scope")).toBe("tooltip");
    expect(link.getAttribute("data-state")).toBe("closed");
    expect(link.id).not.toBe("");
    expect(link.textContent).toBe("Vinny");
  });

  it("leaves an element that takes no focus out of the tab order", () => {
    const host = mount(true, () => h("div", { role: "img", "aria-label": "Tony Soprano" }));
    const picture = trigger(host);
    expect(picture.tagName).toBe("DIV");
    expect(picture.getAttribute("role")).toBe("img");
    expect(picture.hasAttribute("tabindex")).toBe(false);
    expect(host.querySelector("button")).toBeNull();
  });

  it("opens on hover, and describes its trigger while open", async () => {
    const host = mount(true);
    expect(popup().getAttribute("data-state")).toBe("closed");
    hover(trigger(host));
    await settle();
    expect(popup().getAttribute("data-state")).toBe("open");
    expect(popup().textContent).toBe("Vinny Rossi");
    expect(trigger(host).getAttribute("data-state")).toBe("open");
    expect(trigger(host).getAttribute("aria-describedby")).toBe(popup().id);
  });

  it("opens on keyboard focus, and closes on blur", async () => {
    const host = mount(true);
    focusByKey(trigger(host));
    await settle();
    expect(popup().getAttribute("data-state")).toBe("open");
    trigger(host).blur();
    await settle();
    expect(popup().getAttribute("data-state")).toBe("closed");
  });
});

describe("Tooltip without as-child", () => {
  it.each([[undefined], [false]])(
    "as-child %s: its own button is the trigger, around the slot",
    (asChild) => {
      const host = mount(asChild);
      const button = trigger(host);
      expect(host.firstElementChild).toBe(button);
      expect(button.tagName).toBe("BUTTON");
      expect([...button.classList]).toEqual(["tooltip__trigger"]);
      const link = button.querySelector("a")!;
      expect(button.firstElementChild).toBe(link);
      expect([...link.classList]).toEqual(["mine"]);
      expect(link.hasAttribute("data-scope")).toBe(false);
    },
  );

  it("opens on hover and on keyboard focus", async () => {
    const host = mount(undefined);
    hover(trigger(host));
    await settle();
    expect(popup().getAttribute("data-state")).toBe("open");
    expect(trigger(host).getAttribute("aria-describedby")).toBe(popup().id);
    mounted.splice(0).forEach(({ app, host: el }) => (app.unmount(), el.remove()));
    const again = mount(undefined);
    focusByKey(trigger(again));
    await settle();
    expect(popup().getAttribute("data-state")).toBe("open");
  });

  it("disabled renders the slot alone, as-child or not", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(Tooltip, { content: "x", disabled: true, asChild: true }, () => h("a", "Vinny")),
    });
    app.mount(host);
    mounted.push({ app, host });
    expect(host.innerHTML).toBe("<a>Vinny</a>");
  });
});
