// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { CollectionHeader } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The filter is a zag tabs machine, which finds its triggers by escaped id and
// measures its indicator; jsdom has neither CSS.escape nor ResizeObserver.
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

/** Type into the search box as a reader would: React hears the native input event. */
async function type(el: Element, text: string) {
  const input = el.querySelector<HTMLInputElement>("input[type='search']")!;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const tabs = (el: Element) => [...el.querySelectorAll<HTMLElement>("[role='tab']")];
const selected = (el: Element) =>
  tabs(el).find((tab) => tab.getAttribute("aria-selected") === "true")?.textContent;

/** Choose a tab by its text, as a click does. */
async function pick(el: Element, label: string) {
  const tab = tabs(el).find((entry) => entry.textContent === label);
  if (!tab) throw new Error(`no tab "${label}"`);
  await act(async () => tab.click());
}

const CATEGORIES = [
  { id: "news", label: "News" },
  { id: "guides", label: "Guides" },
];

describe("CollectionHeader", () => {
  it("renders a titled section whose heading is the page's, and nothing it wasn't given", async () => {
    const { el } = await render(
      <CollectionHeader
        eyebrow="Blog"
        title="Notes from the team"
        description="What we shipped and what we learned."
        actions={<a href="#feed">Subscribe</a>}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-collection-header block-collection-header--align-start",
    );
    const layout = section.querySelector(
      ":scope > .block-section__inner > .block-collection-header__layout",
    )!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "section-header section-header--lg",
    ]);
    const title = layout.querySelector("h1.section-header__title")!;
    expect(title.textContent).toBe("Notes from the team");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(layout.querySelector(".section-header__eyebrow")!.textContent).toBe("Blog");
    expect(layout.querySelector(".section-header__actions a")!.textContent).toBe("Subscribe");
    expect(section.querySelector("[role='status']")).toBeNull();
  });

  it("draws the featured entry under the heading and above the controls", async () => {
    const { el } = await render(
      <CollectionHeader
        title="Blog"
        featured={<article>Featured post</article>}
        categories={CATEGORIES}
        allLabel="All"
        search={{ placeholder: "Search posts" }}
      />,
    );
    const layout = el.querySelector(".block-collection-header__layout")!;
    expect([...layout.children].map((c) => c.className.split(" ")[0])).toEqual([
      "section-header",
      "block-collection-header__featured",
      "block-collection-header__controls",
    ]);
    expect(layout.querySelector(".block-collection-header__featured")!.textContent).toBe(
      "Featured post",
    );
    const controls = layout.querySelector(".block-collection-header__controls")!;
    expect([...controls.children].map((c) => c.className)).toEqual([
      "block-collection-header__filter",
      "block-collection-header__search",
    ]);
  });

  it("names the filter Category, with All first and nothing narrowed", async () => {
    const { el } = await render(
      <CollectionHeader title="Blog" categories={CATEGORIES} allLabel="All posts" />,
    );
    const filter = el.querySelector(".block-collection-header__filter")!;
    expect(filter.getAttribute("role")).toBe("group");
    expect(filter.getAttribute("aria-label")).toBe("Category");
    expect(filter.querySelector(":scope > .tabs.tabs--horizontal")).not.toBeNull();
    expect(tabs(el).map((tab) => tab.textContent)).toEqual(["All posts", "News", "Guides"]);
    expect(tabs(el).map((tab) => tab.getAttribute("data-value"))).toEqual(["all", "0", "1"]);
    expect(selected(el)).toBe("All posts");
    expect(el.querySelector(".block-collection-header__search")).toBeNull();
  });

  it("takes filterLabel and the search's label and placeholder", async () => {
    const { el } = await render(
      <CollectionHeader
        title="Blog"
        categories={CATEGORIES}
        allLabel="All"
        filterLabel="Topic"
        search={{ label: "Search posts", placeholder: "Find a post" }}
      />,
    );
    expect(el.querySelector(".block-collection-header__filter")!.getAttribute("aria-label")).toBe(
      "Topic",
    );
    const input = el.querySelector<HTMLInputElement>("input[type='search']")!;
    expect(input.getAttribute("aria-label")).toBe("Search posts");
    expect(input.placeholder).toBe("Find a post");
  });

  it("names the search Search by default", async () => {
    const { el } = await render(<CollectionHeader title="Blog" search={{}} />);
    expect(el.querySelector("input[type='search']")!.getAttribute("aria-label")).toBe("Search");
    expect(el.querySelector(".block-collection-header__filter")).toBeNull();
  });

  it("chooses a category on its own, and reports its id, then null for All", async () => {
    const onCategoryChange = vi.fn();
    const { el } = await render(
      <CollectionHeader
        title="Blog"
        categories={CATEGORIES}
        allLabel="All"
        onCategoryChange={onCategoryChange}
      />,
    );
    await pick(el, "Guides");
    expect(selected(el)).toBe("Guides");
    expect(onCategoryChange).toHaveBeenLastCalledWith("guides");
    await pick(el, "All");
    expect(selected(el)).toBe("All");
    expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    expect(onCategoryChange).toHaveBeenCalledTimes(2);
    // Choosing the chosen tab again reports nothing.
    await pick(el, "All");
    expect(onCategoryChange).toHaveBeenCalledTimes(2);
  });

  it("starts at defaultCategory", async () => {
    const { el } = await render(
      <CollectionHeader
        title="Blog"
        categories={CATEGORIES}
        allLabel="All"
        defaultCategory="news"
      />,
    );
    expect(selected(el)).toBe("News");
  });

  it("follows a controlled category, and shows All for one it does not list", async () => {
    const onCategoryChange = vi.fn();
    const ui = (category: string | null) => (
      <CollectionHeader
        title="Blog"
        categories={CATEGORIES}
        allLabel="All"
        category={category}
        onCategoryChange={onCategoryChange}
      />
    );
    const { el, rerender } = await render(ui("news"));
    expect(selected(el)).toBe("News");
    // Controlled: a click reports, and the filter stays where the page holds it.
    await pick(el, "Guides");
    expect(onCategoryChange).toHaveBeenLastCalledWith("guides");
    expect(selected(el)).toBe("News");
    await rerender(ui("guides"));
    expect(selected(el)).toBe("Guides");
    await rerender(ui("gone"));
    expect(selected(el)).toBe("All");
    await rerender(ui(null));
    expect(selected(el)).toBe("All");
  });

  it("holds the search text on its own, and reports each change", async () => {
    const onQueryChange = vi.fn();
    const { el } = await render(
      <CollectionHeader
        title="Blog"
        search={{}}
        defaultQuery="tok"
        onQueryChange={onQueryChange}
      />,
    );
    const input = el.querySelector<HTMLInputElement>("input[type='search']")!;
    expect(input.value).toBe("tok");
    await type(el, "tokens");
    expect(input.value).toBe("tokens");
    expect(onQueryChange).toHaveBeenLastCalledWith("tokens");
  });

  it("follows a controlled query", async () => {
    const onQueryChange = vi.fn();
    const ui = (query: string) => (
      <CollectionHeader title="Blog" search={{}} query={query} onQueryChange={onQueryChange} />
    );
    const { el, rerender } = await render(ui("grid"));
    const input = el.querySelector<HTMLInputElement>("input[type='search']")!;
    expect(input.value).toBe("grid");
    await type(el, "grids");
    expect(onQueryChange).toHaveBeenLastCalledWith("grids");
    expect(input.value).toBe("grid");
    await rerender(ui("grids"));
    expect(input.value).toBe("grids");
  });

  it("centres the heading and the controls", async () => {
    const { el } = await render(
      <CollectionHeader title="Blog" align="center" categories={CATEGORIES} allLabel="All" />,
    );
    expect(el.querySelector("section")!.className).toContain(
      "block-collection-header--align-center",
    );
    expect(el.querySelector(".section-header")!.className).toContain("section-header--center");
  });

  it("takes headingLevel, and no heading at all without a title", async () => {
    const { el, rerender } = await render(<CollectionHeader title="Blog" headingLevel={2} />);
    expect(el.querySelector("h2.section-header__title")).not.toBeNull();
    await rerender(<CollectionHeader aria-label="Blog" search={{}} />);
    expect(el.querySelector(".section-header")).toBeNull();
    expect(el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.querySelector("section")!.getAttribute("aria-label")).toBe("Blog");
  });

  it("keeps a caller's own name for the section", async () => {
    const { el } = await render(<CollectionHeader title="Blog" aria-label="Posts" />);
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Posts");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("forwards its ref, takes render, tone and className", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <CollectionHeader
        ref={ref}
        render={<header />}
        tone="inverse"
        className="mine"
        title="Blog"
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("HEADER");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.className).toContain("block-collection-header");
    expect(root.className).toContain("mine");
  });

  it("stamps the page's direction on its tabs and search, and nothing else changes", () => {
    const ui = (
      <CollectionHeader
        title="Blog"
        featured={<p>Featured</p>}
        categories={CATEGORIES}
        allLabel="All"
        search={{}}
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".tabs")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const align of ["start", "center"] as const) {
      const ui = (
        <CollectionHeader
          align={align}
          eyebrow="Blog"
          title="Notes from the team"
          description="What we shipped."
          featured={<p>Featured</p>}
          categories={CATEGORIES}
          allLabel="All"
          defaultCategory="guides"
          search={{ placeholder: "Search posts" }}
          defaultQuery="tok"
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
      expect(errors, align).not.toHaveBeenCalled();
      errors.mockRestore();
      expect(selected(host), align).toBe("Guides");
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
