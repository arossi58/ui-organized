// The Svelte blocks in jsdom, and on the server. React's blocks.test.tsx is the
// twin; the parity gate compares the two libraries' markup directly.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  createRawSnippet,
  flushSync,
  hydrate,
  mount,
  unmount,
  type Component,
  type Snippet,
} from "svelte";
import { render as renderOnServer } from "svelte/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Container, Grid, Section } from "./index.js";
import type { BlockGridColumns, BlockPadding, BlockTone, BlockWidth } from "./types.js";

const TONES: BlockTone[] = ["default", "subtle", "inverse", "none"];
const PADDINGS: BlockPadding[] = ["none", "sm", "md", "lg"];
const WIDTHS: BlockWidth[] = ["sm", "md", "lg", "full"];
const COLUMNS: BlockGridColumns[] = [1, 2, 3, 4];

/** A caller's children: one element of markup, as a snippet. */
const markup = (html: string): Snippet => createRawSnippet(() => ({ render: () => html }));

/** An element's child elements, as markup: Svelte's anchor comments aren't content. */
const childElements = (el: Element) => [...el.children].map((child) => child.outerHTML);

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
});

function render<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
): HTMLElement {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(component, { target, props });
  flushSync();
  return target.firstElementChild as HTMLElement;
}

describe("Section", () => {
  it("renders a section around a centred inner column", () => {
    const section = render(Section, { children: markup("<p>Body</p>") });
    expect(section.tagName).toBe("SECTION");
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md",
    );
    expect(section.children).toHaveLength(1);
    const inner = section.firstElementChild!;
    expect(inner.tagName).toBe("DIV");
    expect(inner.className).toBe("block-container block-container--lg block-section__inner");
    expect(childElements(inner)).toEqual(["<p>Body</p>"]);
  });

  it.each(TONES)("takes the %s tone", (tone) => {
    const section = render(Section, { tone });
    expect(section.classList.contains(`block-section--${tone}`)).toBe(true);
  });

  it.each(PADDINGS)("takes the %s padding", (padding) => {
    const section = render(Section, { padding });
    expect(section.className).toBe(
      `block-section block-section--default block-section--padding-${padding}`,
    );
  });

  it.each(WIDTHS)("puts the %s width on its inner column", (width) => {
    const section = render(Section, { width });
    expect(section.firstElementChild!.className).toBe(
      `block-container block-container--${width} block-section__inner`,
    );
  });

  it("renders `as` as the host, keeping its classes and the caller's", () => {
    const footer = render(Section, {
      as: "footer",
      tone: "inverse",
      class: "mine",
      children: markup("<p>Legal</p>"),
    });
    expect(footer.tagName).toBe("FOOTER");
    expect(target!.querySelector("section")).toBeNull();
    expect(footer.className).toBe(
      "block-section block-section--inverse block-section--padding-md mine",
    );
    expect(footer.getAttribute("data-tone")).toBe("inverse");
    expect(footer.querySelector(".block-section__inner")!.textContent).toBe("Legal");
  });

  it("spreads the rest onto the host, handlers included", () => {
    const onclick = vi.fn();
    const section = render(Section, {
      id: "pricing",
      "aria-label": "Pricing",
      "data-testid": "band",
      onclick,
    });
    expect(section.id).toBe("pricing");
    expect(section.getAttribute("aria-label")).toBe("Pricing");
    expect(section.dataset.testid).toBe("band");
    section.click();
    expect(onclick).toHaveBeenCalledOnce();
    expect(section.firstElementChild!.attributes).toHaveLength(1);
  });
});

describe("data-tone", () => {
  it.each(TONES)("is %s's attribute from blockToneAttributes", (tone) => {
    const section = render(Section, { tone });
    expect(section.getAttribute("data-tone")).toBe(tone === "inverse" ? "inverse" : null);
  });

  it("keeps a caller's data-tone unless the tone is inverse, as React's spread does", () => {
    expect(render(Section, { "data-tone": "brand" }).getAttribute("data-tone")).toBe("brand");
    unmount(app!);
    app = undefined;
    const inverse = render(Section, { tone: "inverse", "data-tone": "brand" });
    expect(inverse.getAttribute("data-tone")).toBe("inverse");
  });

  it("is never set by Container or Grid", () => {
    expect(render(Container, {}).hasAttribute("data-tone")).toBe(false);
    unmount(app!);
    app = undefined;
    expect(render(Grid, {}).hasAttribute("data-tone")).toBe(false);
  });
});

describe("Container", () => {
  it("renders an lg div around its children", () => {
    const container = render(Container, { children: markup("<p>Page</p>") });
    expect(container.tagName).toBe("DIV");
    expect(container.className).toBe("block-container block-container--lg");
    expect(childElements(container)).toEqual(["<p>Page</p>"]);
  });

  it.each(WIDTHS)("takes the %s width", (width) => {
    expect(render(Container, { width }).className).toBe(
      `block-container block-container--${width}`,
    );
  });

  it("renders `as` as the host and adds the caller's class", () => {
    const main = render(Container, { as: "main", width: "md", class: "x" });
    expect(main.tagName).toBe("MAIN");
    expect(main.className).toBe("block-container block-container--md x");
  });

  it("spreads the rest onto the host", () => {
    const container = render(Container, { id: "page", role: "region", "aria-label": "Page" });
    expect(container.id).toBe("page");
    expect(container.getAttribute("role")).toBe("region");
    expect(container.getAttribute("aria-label")).toBe("Page");
  });
});

describe("Grid", () => {
  it("defaults to three columns and the md gap", () => {
    const grid = render(Grid, { children: markup("<div>A</div>") });
    expect(grid.tagName).toBe("DIV");
    expect(grid.className).toBe("block-grid block-grid--cols-3 block-grid--gap-md");
    expect(childElements(grid)).toEqual(["<div>A</div>"]);
  });

  it.each(COLUMNS)("takes %i columns", (columns) => {
    expect(render(Grid, { columns }).className).toBe(
      `block-grid block-grid--cols-${columns} block-grid--gap-md`,
    );
  });

  it("takes the lg gap", () => {
    expect(render(Grid, { gap: "lg" }).className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-lg",
    );
  });

  it("renders as a list when asked, and adds the caller's class", () => {
    const list = render(Grid, {
      as: "ul",
      columns: 4,
      gap: "lg",
      class: "plans",
      children: markup("<li>One</li>"),
    });
    expect(list.tagName).toBe("UL");
    expect(list.className).toBe("block-grid block-grid--cols-4 block-grid--gap-lg plans");
    expect(list.querySelectorAll("li")).toHaveLength(1);
  });

  it("spreads the rest onto the host", () => {
    const grid = render(Grid, { id: "plans", "aria-label": "Plans" });
    expect(grid.id).toBe("plans");
    expect(grid.getAttribute("aria-label")).toBe("Plans");
  });
});

/**
 * On the server. The imports above are client builds, which svelte/server can't
 * render, so this half asks vite-plugin-svelte for each component's server
 * build (its `direct` query, which compiles one file with the options given;
 * the blocks import no other component, so one file is the whole build).
 * Svelte's `createRawSnippet` has a server twin too, but the package's exports
 * map hands this suite the client one, so the server one comes by path.
 */
describe("server rendering", () => {
  const SERVER_BUILD = `?svelte&direct&type=script&compilerOptions=${encodeURIComponent(
    JSON.stringify({ generate: "server" }),
  )}`;
  const BLOCKS = ["Section", "Container", "Grid"] as const;
  type Block = (typeof BLOCKS)[number];

  const builds = {} as Record<Block, Component<Record<string, unknown>>>;
  let serverSnippet: typeof createRawSnippet;

  beforeAll(async () => {
    for (const name of BLOCKS) {
      const url = `./components/${name}/${name}.svelte${SERVER_BUILD}`;
      builds[name] = (await import(/* @vite-ignore */ url)).default;
    }
    const svelteRoot = dirname(createRequire(import.meta.url).resolve("svelte/package.json"));
    ({ createRawSnippet: serverSnippet } = await import(
      /* @vite-ignore */ join(svelteRoot, "src/index-server.js")
    ));
  });

  /** The server's body for a block, with `children` as its one child element. */
  const serverBody = (name: Block, props: Record<string, unknown>, children?: string) =>
    renderOnServer(builds[name], {
      props: children
        ? { ...props, children: serverSnippet(() => ({ render: () => children })) }
        : props,
    }).body;

  /** Server markup, without Svelte's hydration comments. */
  const ssr = (name: Block, props: Record<string, unknown>, children?: string) =>
    serverBody(name, props, children).replace(/<!--[\s\S]*?-->/g, "");

  it("renders a Section with its defaults", () => {
    expect(ssr("Section", {}, "<p>Body</p>")).toBe(
      '<section class="block-section block-section--default block-section--padding-md">' +
        '<div class="block-container block-container--lg block-section__inner"><p>Body</p></div>' +
        "</section>",
    );
  });

  it("renders an inverse Section as another element, with the rest", () => {
    const html = ssr("Section", { as: "footer", tone: "inverse", id: "legal", class: "mine" });
    const footer = new DOMParser().parseFromString(html, "text/html").body.firstElementChild!;
    expect(footer.tagName).toBe("FOOTER");
    expect(footer.getAttribute("data-tone")).toBe("inverse");
    expect(footer.id).toBe("legal");
    expect(footer.className).toBe(
      "block-section block-section--inverse block-section--padding-md mine",
    );
  });

  it("renders a Container and a Grid with their defaults", () => {
    expect(ssr("Container", {}, "<p>Page</p>")).toBe(
      '<div class="block-container block-container--lg"><p>Page</p></div>',
    );
    expect(ssr("Grid", {}, "<div>A</div>")).toBe(
      '<div class="block-grid block-grid--cols-3 block-grid--gap-md"><div>A</div></div>',
    );
  });

  it("renders a Grid as a list", () => {
    expect(ssr("Grid", { as: "ul", columns: 2, gap: "lg" }, "<li>One</li>")).toBe(
      '<ul class="block-grid block-grid--cols-2 block-grid--gap-lg"><li>One</li></ul>',
    );
  });

  it.each([
    [
      "Section",
      { tone: "inverse", padding: "lg", width: "sm", as: "footer", id: "legal", class: "mine" },
      "<p>Legal</p>",
    ],
    ["Container", { width: "full", as: "main", "aria-label": "Page" }, "<p>Page</p>"],
    ["Grid", { columns: 4, gap: "lg", as: "ul", class: "plans" }, "<li>One</li>"],
  ] as const)("renders %s the same on the server as in the browser", (name, props, children) => {
    const client = { Section, Container, Grid }[name] as Component<Record<string, unknown>>;
    render(client, { ...props, children: markup(children) });
    expect(target!.innerHTML.replace(/<!--[\s\S]*?-->/g, "")).toBe(ssr(name, props, children));
  });

  it("hydrates its server markup, adopting the server's elements", () => {
    const props = { tone: "inverse", id: "cta", class: "mine" } as const;
    target = document.createElement("div");
    target.innerHTML = serverBody("Section", props, "<p>Go</p>");
    document.body.appendChild(target);
    const before = target.innerHTML;
    const section = target.querySelector("section")!;
    const onclick = vi.fn();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(Section, {
        target,
        props: { ...props, onclick, children: markup("<p>Go</p>") },
      });
      flushSync();
      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    expect(target.innerHTML).toBe(before);
    section.click();
    expect(onclick).toHaveBeenCalledOnce();
  });
});
