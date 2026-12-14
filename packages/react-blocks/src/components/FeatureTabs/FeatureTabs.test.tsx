// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeatureTabs, type FeatureTabsItem } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Ark's tabs and accordion find their parts by escaped id and measure the tab
// indicator; jsdom has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Zag takes a click only on a focused trigger; a browser focuses it on press. */
async function click(element: Element | null) {
  if (!element) throw new Error("nothing to click");
  await act(async () => (element as HTMLElement).focus());
  await act(async () => (element as HTMLElement).click());
}

const Bolt = (props: Record<string, unknown>) => <svg data-icon="bolt" {...props} />;

const ITEMS: FeatureTabsItem[] = [
  {
    id: "sync",
    label: "Live sync",
    icon: Bolt,
    title: "Every change, everywhere",
    description: "Edits land on every device as they happen.",
    action: { label: "How sync works", href: "#sync" },
    media: <img src="sync.png" alt="Two devices in step" />,
  },
  {
    label: "Sharing",
    title: "Share a link",
    description: "Anyone with the link can read it.",
    media: <img src="share.png" alt="A shared page" />,
  },
  {
    label: "History",
    description: "Every version, kept for a year.",
  },
];

const tabs = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".tabs__tab")];
const panels = (el: Element) => [...el.querySelectorAll<HTMLElement>(".tabs__panel")];
// The panel losing the selection waits on an exit animation jsdom never runs,
// so it stays unhidden there: the selected one is the open one.
const visiblePanel = (el: Element) =>
  panels(el).find((panel) => panel.getAttribute("data-state") === "open");
const triggers = (el: Element) => [
  ...el.querySelectorAll<HTMLButtonElement>(".accordion__trigger"),
];
const expanded = (el: Element) =>
  triggers(el).map((trigger) => trigger.getAttribute("aria-expanded") === "true");

describe("FeatureTabs", () => {
  it("renders a titled section over a row of tabs, the first selected", async () => {
    const { el } = await render(
      <FeatureTabs
        eyebrow="Features"
        title="Work from anywhere"
        description="Three things that make it easy."
        items={ITEMS}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-feature-tabs block-feature-tabs--tabs block-feature-tabs--media-end block-feature-tabs--align-start",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const layout = section.querySelector(".block-section__inner > .block-feature-tabs__layout")!;
    expect([...layout.children].map((child) => child.className.split(" ")[0])).toEqual([
      "section-header",
      "tabs",
    ]);
    expect(layout.querySelector(".tabs")!.classList.contains("block-feature-tabs__tabs")).toBe(
      true,
    );
    expect(tabs(el).map((tab) => tab.textContent)).toEqual(["Live sync", "Sharing", "History"]);
    expect(tabs(el)[0]!.getAttribute("aria-selected")).toBe("true");
    expect(tabs(el)[0]!.querySelector(".block-feature-tabs__label svg[data-icon='bolt']")).not.toBe(
      null,
    );
    expect(panels(el)).toHaveLength(3);
    expect(visiblePanel(el)!.textContent).toContain("Every change, everywhere");
  });

  it("lays each panel out as text then media, the title a level below the section's", async () => {
    const { el } = await render(<FeatureTabs title="Work from anywhere" items={ITEMS} />);
    const [first, , third] = panels(el).map((panel) => panel.firstElementChild!);
    expect(first!.className).toBe("block-feature-tabs__panel");
    expect([...first!.children].map((child) => child.className)).toEqual([
      "block-feature-tabs__text",
      "block-feature-tabs__media",
    ]);
    const text = first!.querySelector(".block-feature-tabs__text")!;
    expect([...text.children].map((child) => child.tagName + "." + child.classList[0])).toEqual([
      "H3.block-feature-tabs__title",
      "P.block-feature-tabs__description",
      "DIV.block-feature-tabs__action",
    ]);
    const link = text.querySelector(".block-feature-tabs__action a")!;
    expect(link.getAttribute("href")).toBe("#sync");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(first!.querySelector(".block-feature-tabs__media img")!.getAttribute("alt")).toBe(
      "Two devices in step",
    );
    // No title and no media: only what the item has.
    expect([...third!.children].map((child) => child.className)).toEqual([
      "block-feature-tabs__text",
    ]);
    expect(third!.querySelector("h3")).toBeNull();
  });

  it("sets each panel's title from headingLevel, or at it without a section title", async () => {
    const { el, rerender } = await render(
      <FeatureTabs title="Work" headingLevel={3} items={ITEMS} />,
    );
    expect(el.querySelector(".block-feature-tabs__title")!.tagName).toBe("H4");
    await rerender(<FeatureTabs aria-label="Features" items={ITEMS} />);
    expect(el.querySelector(".section-header")).toBeNull();
    expect(el.querySelector(".block-feature-tabs__title")!.tagName).toBe("H2");
    expect(el.querySelector("section")!.getAttribute("aria-label")).toBe("Features");
    expect(el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("keys its tabs by position, so a label with a space never splits an id reference", async () => {
    const { el } = await render(<FeatureTabs title="Work" items={ITEMS} />);
    for (const tab of tabs(el)) expect(tab.id).not.toMatch(/\s/);
    for (const panel of panels(el)) {
      const labelledBy = panel.getAttribute("aria-labelledby")!;
      expect(labelledBy).not.toMatch(/\s/);
      expect(document.getElementById(labelledBy)).not.toBeNull();
    }
  });

  it("selects another tab on a click, and reports the item's id or label", async () => {
    const onValueChange = vi.fn();
    const { el } = await render(
      <FeatureTabs title="Work" items={ITEMS} onValueChange={onValueChange} />,
    );
    await click(tabs(el)[1]!);
    expect(tabs(el)[1]!.getAttribute("aria-selected")).toBe("true");
    expect(visiblePanel(el)!.textContent).toContain("Share a link");
    expect(onValueChange).toHaveBeenLastCalledWith("Sharing");
    await click(tabs(el)[0]!);
    expect(onValueChange).toHaveBeenLastCalledWith("sync");
  });

  it("starts on defaultValue, and on the first item for a value no item has", async () => {
    const { el, rerender } = await render(
      <FeatureTabs title="Work" items={ITEMS} defaultValue="History" />,
    );
    expect(tabs(el)[2]!.getAttribute("aria-selected")).toBe("true");
    await rerender(<FeatureTabs key="b" title="Work" items={ITEMS} defaultValue="missing" />);
    expect(tabs(el)[0]!.getAttribute("aria-selected")).toBe("true");
  });

  it("follows a controlled value, and only asks to change it", async () => {
    const onValueChange = vi.fn();
    const { el, rerender } = await render(
      <FeatureTabs title="Work" items={ITEMS} value="Sharing" onValueChange={onValueChange} />,
    );
    expect(tabs(el)[1]!.getAttribute("aria-selected")).toBe("true");
    await click(tabs(el)[2]!);
    expect(onValueChange).toHaveBeenCalledWith("History");
    expect(tabs(el)[1]!.getAttribute("aria-selected")).toBe("true");
    await rerender(
      <FeatureTabs title="Work" items={ITEMS} value="History" onValueChange={onValueChange} />,
    );
    expect(tabs(el)[2]!.getAttribute("aria-selected")).toBe("true");
  });

  it("names its media position and alignment, and centres the heading", async () => {
    const { el } = await render(
      <FeatureTabs title="Work" items={ITEMS} mediaPosition="start" align="center" />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-feature-tabs--media-start")).toBe(true);
    expect(section.classList.contains("block-feature-tabs--align-center")).toBe(true);
    expect(section.querySelector(".section-header")!.className).toContain("section-header--center");
  });

  it("renders actions through renderLink, and takes render and a ref", async () => {
    const ref = createRef<HTMLElement>();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const { el } = await render(
      <FeatureTabs
        ref={ref}
        render={<article />}
        tone="inverse"
        title="Work"
        items={ITEMS}
        renderLink={renderLink}
      />,
    );
    const article = el.querySelector("article")!;
    expect(ref.current).toBe(article);
    expect(article.getAttribute("data-tone")).toBe("inverse");
    expect(renderLink).toHaveBeenCalledWith(ITEMS[0]!.action);
    expect(el.querySelector(".block-feature-tabs__action button.router")).not.toBeNull();
  });

  describe("accordion", () => {
    it("opens the first item beside its media, each trigger in a heading", async () => {
      const { el } = await render(<FeatureTabs title="Work" variant="accordion" items={ITEMS} />);
      const section = el.querySelector("section")!;
      expect(section.classList.contains("block-feature-tabs--accordion")).toBe(true);
      const split = section.querySelector(
        ".block-feature-tabs__layout > .block-feature-tabs__split",
      )!;
      expect([...split.children].map((child) => child.classList[1] ?? child.classList[0])).toEqual([
        "accordion--default",
        "block-feature-tabs__aside",
      ]);
      expect(split.firstElementChild!.classList.contains("block-feature-tabs__accordion")).toBe(
        true,
      );
      expect(section.querySelector(".tabs")).toBeNull();
      expect(expanded(el)).toEqual([true, false, false]);
      for (const trigger of triggers(el)) expect(trigger.parentElement!.tagName).toBe("H3");
      expect(triggers(el)[0]!.querySelector("svg[data-icon='bolt']")).not.toBeNull();
      // The open item's media in the column beside the list…
      const aside = split.querySelector(".block-feature-tabs__aside")!;
      expect(aside.querySelector(".block-feature-tabs__media img")!.getAttribute("src")).toBe(
        "sync.png",
      );
      // …and each item's own in its panel, for the narrow layout.
      const panel = el.querySelector(".accordion__content > .block-feature-tabs__panel")!;
      expect([...panel.children].map((child) => child.className.split(" ")[0])).toEqual([
        "block-feature-tabs__description",
        "block-feature-tabs__action",
        "block-feature-tabs__media",
      ]);
      // The title is the tabs' alone.
      expect(el.querySelector(".block-feature-tabs__title")).toBeNull();
    });

    it("keeps one item open: another replaces it, and the open one won't close", async () => {
      const onValueChange = vi.fn();
      const { el } = await render(
        <FeatureTabs
          title="Work"
          variant="accordion"
          items={ITEMS}
          onValueChange={onValueChange}
        />,
      );
      await click(triggers(el)[0]!);
      expect(expanded(el)).toEqual([true, false, false]);
      expect(onValueChange).not.toHaveBeenCalled();

      await click(triggers(el)[1]!);
      expect(expanded(el)).toEqual([false, true, false]);
      expect(onValueChange).toHaveBeenLastCalledWith("Sharing");
      expect(el.querySelector(".block-feature-tabs__aside img")!.getAttribute("src")).toBe(
        "share.png",
      );

      // An item without media leaves the column empty, but in place.
      await click(triggers(el)[2]!);
      expect(expanded(el)).toEqual([false, false, true]);
      const aside = el.querySelector(".block-feature-tabs__aside")!;
      expect(aside.children).toHaveLength(0);
    });

    it("drops the media column when no item has media", async () => {
      const { el } = await render(
        <FeatureTabs
          variant="accordion"
          aria-label="Features"
          items={ITEMS.map(({ media: _media, ...item }) => item)}
        />,
      );
      expect(el.querySelector(".block-feature-tabs__aside")).toBeNull();
      // No section title: the triggers sit in level 2 headings.
      expect(triggers(el)[0]!.parentElement!.tagName).toBe("H2");
    });

    it("follows a controlled value", async () => {
      const onValueChange = vi.fn();
      const { el, rerender } = await render(
        <FeatureTabs
          title="Work"
          variant="accordion"
          items={ITEMS}
          value="History"
          onValueChange={onValueChange}
        />,
      );
      expect(expanded(el)).toEqual([false, false, true]);
      await click(triggers(el)[0]!);
      expect(onValueChange).toHaveBeenCalledWith("sync");
      expect(expanded(el)).toEqual([false, false, true]);
      await rerender(
        <FeatureTabs
          title="Work"
          variant="accordion"
          items={ITEMS}
          value="sync"
          onValueChange={onValueChange}
        />,
      );
      expect(expanded(el)).toEqual([true, false, false]);
    });
  });

  for (const variant of ["tabs", "accordion"] as const) {
    it(`hydrates its server markup without a mismatch (${variant})`, async () => {
      const ui = (
        <FeatureTabs
          eyebrow="Features"
          title="Work from anywhere"
          variant={variant}
          items={ITEMS}
          defaultValue="Sharing"
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      await act(async () => {
        const root = hydrateRoot(host, ui);
        unmount = () => root.unmount();
      });
      expect(errors).not.toHaveBeenCalled();
      errors.mockRestore();
    });
  }
});
