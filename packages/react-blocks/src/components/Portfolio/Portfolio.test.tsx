// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Portfolio, type PortfolioFilter, type PortfolioItem } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The filter is Ark's tabs, which find their parts by escaped id and measure
// the tab indicator; jsdom has neither CSS.escape nor ResizeObserver.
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

const tabs = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".tabs__tab")];

/** Pick a tab by its text. Zag takes a click only on a focused trigger; a browser focuses it on press. */
async function pick(el: Element, label: string) {
  const tab = tabs(el).find((entry) => entry.textContent === label);
  if (!tab) throw new Error(`no tab "${label}"`);
  await act(async () => tab.focus());
  await act(async () => tab.click());
}

const FILTER: PortfolioFilter = {
  allLabel: "All work",
  categories: [
    { id: "brand", label: "Branding" },
    { id: "web", label: "Websites" },
    { id: "print", label: "Print" },
  ],
};

const ITEMS: PortfolioItem[] = [
  {
    title: "Harbour",
    href: "/work/harbour",
    description: "A new identity for a ferry line.",
    image: { src: "harbour.jpg", alt: "A ferry at a pier", width: 1200, height: 900 },
    categories: ["brand", "web"],
    tags: ["2026", "Identity"],
  },
  {
    id: "atlas",
    title: (
      <>
        Atlas <em>Maps</em>
      </>
    ),
    image: { src: "atlas.jpg", alt: "", width: 800, height: 1200 },
    categories: ["web"],
  },
  {
    title: "Field notes",
    image: { src: "notes.jpg", alt: "" },
  },
];

const titles = (el: Element) =>
  [...el.querySelectorAll(".block-entry__title")].map((title) => title.textContent);
const status = (el: Element) => el.querySelector(".block-portfolio__status")!.textContent;

describe("Portfolio", () => {
  it("renders a titled section over a grid of projects, three across", async () => {
    const { el } = await render(
      <Portfolio
        eyebrow="Work"
        title="Selected projects"
        description="A few things we made last year."
        items={ITEMS}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-portfolio block-portfolio--grid block-portfolio--align-start block-portfolio--aspect-landscape",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const body = section.querySelector(".block-portfolio__layout > .block-portfolio__body")!;
    // No filter: the list alone, with no tabs and no live region.
    expect([...body.children].map((child) => child.className)).toEqual([
      "block-portfolio__list block-portfolio__list--grid block-portfolio__list--cols-3",
    ]);
    expect(
      body.querySelectorAll("ul > li.block-portfolio__item > article.block-entry"),
    ).toHaveLength(3);
    expect(titles(el)).toEqual(["Harbour", "Atlas Maps", "Field notes"]);
  });

  it("draws a project as an entry card: image, title, description, then tags", async () => {
    const { el } = await render(<Portfolio title="Work" items={ITEMS} />);
    const [first, second, third] = [...el.querySelectorAll("article.block-entry")];
    expect(first!.className).toBe("block-entry block-entry--stacked block-entry--linked");
    const card = first!.firstElementChild!;
    expect(card.className).toBe("card card--default card--padding-none block-entry__card");
    const image = card.querySelector<HTMLImageElement>(".block-entry__media > img")!;
    expect(image.className).toBe("block-entry__image");
    expect(image.getAttribute("alt")).toBe("A ferry at a pier");
    expect(image.getAttribute("width")).toBe("1200");
    expect(image.getAttribute("height")).toBe("900");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(image.getAttribute("decoding")).toBe("async");

    const body = card.querySelector(".block-entry__body")!;
    expect([...body.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-entry__title",
      "block-entry__text",
      "block-entry__tags",
    ]);
    const heading = body.querySelector(".block-entry__title")!;
    expect(heading.tagName).toBe("H3");
    const links = first!.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0]!.parentElement).toBe(heading);
    expect(links[0]!.getAttribute("href")).toBe("/work/harbour");
    expect(links[0]!.className).toContain("block-entry__link");
    expect(links[0]!.className).toContain("btn--link-neutral");
    expect(
      [...body.querySelectorAll(".block-entry__tags > li > .tag")].map((t) => t.textContent),
    ).toEqual(["2026", "Identity"]);

    // No href: not a link. No size: no width or height.
    expect(second!.className).toBe("block-entry block-entry--stacked");
    expect(second!.querySelector("a")).toBeNull();
    expect(third!.querySelector("img")!.hasAttribute("width")).toBe(false);
    expect(
      [...third!.querySelector(".block-entry__body")!.children].map((child) => child.className),
    ).toEqual(["block-entry__title text-strong-heading-small"]);
  });

  it("takes a masonry, its columns, an aspect ratio and a heading level", async () => {
    const { el, rerender } = await render(
      <Portfolio title="Work" variant="masonry" columns={2} items={ITEMS} />,
    );
    expect(el.querySelector("section")!.classList.contains("block-portfolio--masonry")).toBe(true);
    expect(el.querySelector("ul")!.className).toBe(
      "block-portfolio__list block-portfolio__list--masonry block-portfolio__list--cols-2",
    );
    await rerender(
      <Portfolio aria-label="Work" aspectRatio="square" headingLevel={4} items={ITEMS} />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-portfolio--aspect-square")).toBe(true);
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    // No title: the projects take the section's own level.
    expect(el.querySelector(".block-entry__title")!.tagName).toBe("H4");
  });

  it("filters with tabs, all first, whose chosen panel holds the list", async () => {
    const onCategoryChange = vi.fn();
    const { el } = await render(
      <Portfolio
        title="Work"
        items={ITEMS}
        filter={FILTER}
        onCategoryChange={onCategoryChange}
        noResults="Nothing here yet."
      />,
    );
    const body = el.querySelector(".block-portfolio__body")!;
    expect([...body.children].map((child) => child.className)).toEqual([
      "block-portfolio__filter",
      "block-portfolio__status",
    ]);
    const group = body.querySelector(".block-portfolio__filter")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Category");
    const root = group.firstElementChild!;
    expect(root.classList.contains("tabs")).toBe(true);
    expect(root.classList.contains("block-portfolio__tabs")).toBe(true);
    expect(tabs(el).map((tab) => tab.textContent)).toEqual([
      "All work",
      "Branding",
      "Websites",
      "Print",
    ]);
    expect(tabs(el)[0]!.getAttribute("aria-selected")).toBe("true");

    const panels = [...el.querySelectorAll(".tabs__panel")];
    expect(panels).toHaveLength(4);
    expect(panels[0]!.querySelector(":scope > ul.block-portfolio__list")).not.toBeNull();
    expect(panels.slice(1).every((panel) => panel.childElementCount === 0)).toBe(true);

    const live = el.querySelector(".block-portfolio__status")!;
    expect(live.tagName).toBe("P");
    expect(live.getAttribute("role")).toBe("status");
    // Silent until something changes.
    expect(live.textContent).toBe("");

    await pick(el, "Websites");
    expect(onCategoryChange).toHaveBeenLastCalledWith("web");
    expect(titles(el)).toEqual(["Harbour", "Atlas Maps"]);
    expect(status(el)).toBe("Results: 2");
    const after = [...el.querySelectorAll(".tabs__panel")];
    expect(after[2]!.querySelector(":scope > ul.block-portfolio__list")).not.toBeNull();
    expect(after[0]!.childElementCount).toBe(0);

    await pick(el, "All work");
    expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    expect(titles(el)).toHaveLength(3);
    expect(status(el)).toBe("Results: 3");
  });

  it("shows noResults in the panel of a category that holds nothing", async () => {
    const { el } = await render(
      <Portfolio
        title="Work"
        items={ITEMS}
        filter={FILTER}
        defaultCategory="brand"
        filterLabel="Discipline"
        resultsLabel="{count} projects"
        noResults={<p>No print work yet.</p>}
      />,
    );
    expect(el.querySelector(".block-portfolio__filter")!.getAttribute("aria-label")).toBe(
      "Discipline",
    );
    expect(tabs(el)[1]!.getAttribute("aria-selected")).toBe("true");
    expect(titles(el)).toEqual(["Harbour"]);
    expect(status(el)).toBe("");

    await pick(el, "Print");
    expect(el.querySelector("ul.block-portfolio__list")).toBeNull();
    const panel = el.querySelectorAll(".tabs__panel")[3]!;
    expect(panel.querySelector(":scope > .block-portfolio__empty")!.textContent).toBe(
      "No print work yet.",
    );
    expect(status(el)).toBe("0 projects");
  });

  it("follows a controlled category, and only asks to change it", async () => {
    const onCategoryChange = vi.fn();
    const props = {
      title: "Work",
      items: ITEMS,
      filter: FILTER,
      noResults: "None",
      onCategoryChange,
    };
    const { el, rerender } = await render(<Portfolio {...props} category="web" />);
    expect(titles(el)).toEqual(["Harbour", "Atlas Maps"]);
    await pick(el, "Branding");
    expect(onCategoryChange).toHaveBeenLastCalledWith("brand");
    expect(titles(el)).toEqual(["Harbour", "Atlas Maps"]);

    await rerender(<Portfolio {...props} category="brand" />);
    expect(titles(el)).toEqual(["Harbour"]);
    expect(status(el)).toBe("Results: 1");
    // A category the filter doesn't list is all of them, in the tabs and the list.
    await rerender(<Portfolio {...props} category="film" />);
    expect(titles(el)).toHaveLength(3);
    expect(tabs(el)[0]!.getAttribute("aria-selected")).toBe("true");
  });

  it("narrows by a category only while the filter is shown", async () => {
    const { el } = await render(<Portfolio title="Work" items={ITEMS} defaultCategory="web" />);
    expect(titles(el)).toHaveLength(3);
    expect(el.querySelector(".tabs")).toBeNull();
    expect(el.querySelector(".block-portfolio__status")).toBeNull();
  });

  it("shows noResults for no projects at all, without a filter", async () => {
    const { el } = await render(<Portfolio title="Work" items={[]} noResults="Coming soon." />);
    expect(el.querySelector(".block-portfolio__body > .block-portfolio__empty")!.textContent).toBe(
      "Coming soon.",
    );
  });

  it("centres its heading, and takes render, a ref, renderLink and an item's own render", async () => {
    const ref = createRef<HTMLElement>();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const { el } = await render(
      <Portfolio
        ref={ref}
        render={<div />}
        tone="inverse"
        align="center"
        title="Work"
        renderLink={renderLink}
        items={[
          ITEMS[0]!,
          { ...ITEMS[2]!, render: <button type="button" className="own" /> },
          ITEMS[1]!,
        ]}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("block-portfolio--align-center")).toBe(true);
    expect(root.querySelector(".section-header")!.className).toContain("section-header--center");
    expect(renderLink).toHaveBeenCalledTimes(1);
    expect(el.querySelector("button.router.block-entry__link")!.textContent).toBe("Harbour");
    expect(el.querySelector("button.own.block-entry__link")!.textContent).toBe("Field notes");
    expect(el.querySelectorAll("article.block-entry--linked")).toHaveLength(2);
  });

  it("stamps the page's direction on its tabs, and nothing else changes right to left", () => {
    const plain = <Portfolio variant="masonry" title="Work" items={ITEMS} />;
    expect(renderToStaticMarkup(<DirectionProvider dir="rtl">{plain}</DirectionProvider>)).toBe(
      renderToStaticMarkup(plain),
    );
    const ui = <Portfolio title="Work" items={ITEMS} filter={FILTER} noResults="None" />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["grid", "masonry"] as const) {
      const ui = (
        <Portfolio
          variant={variant}
          title="Work"
          items={ITEMS}
          filter={FILTER}
          defaultCategory="web"
          noResults="None"
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, variant).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
