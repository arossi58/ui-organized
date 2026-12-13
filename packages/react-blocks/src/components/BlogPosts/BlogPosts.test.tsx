// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { BlogPosts, type BlogPost } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

const POSTS: BlogPost[] = [
  {
    title: "Shipping the new editor",
    href: "/blog/editor",
    excerpt: "What changed, and why it took a year.",
    image: { src: "editor.jpg", alt: "", width: 1200, height: 675 },
    tags: ["Product", "Release"],
    author: { name: "Priya Raman", description: "Head of product", avatar: "priya.jpg" },
    date: "3 March 2026",
    dateTime: "2026-03-03",
    detail: "6 min read",
  },
  {
    id: "notes",
    title: (
      <>
        Notes from <em>the field</em>
      </>
    ),
    excerpt: "Six conversations with teams who moved over.",
    author: { name: "Tomás Quintero" },
    date: "Last week",
  },
  { title: "A plain one" },
];

const VARIANTS = ["grid", "list", "featured"] as const;

const entries = (el: Element) => [...el.querySelectorAll("li.block-blog-posts__item > article")];

describe("BlogPosts", () => {
  it("renders a titled section over a grid of posts, three across", async () => {
    const { el } = await render(
      <BlogPosts
        eyebrow="Blog"
        title="From the team"
        description="What we shipped and what we learned."
        posts={POSTS}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-blog-posts block-blog-posts--grid block-blog-posts--align-start",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(section.querySelector(".section-header")!.className).not.toContain(
      "section-header--center",
    );

    const layout = section.querySelector(".block-section__inner > .block-blog-posts__layout")!;
    expect([...layout.children].map((child) => child.className.split(" ")[0])).toEqual([
      "section-header",
      "block-grid",
    ]);
    const list = layout.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-blog-posts__list",
    );
    expect(entries(el)).toHaveLength(3);
    for (const entry of entries(el)) {
      expect(entry.classList.contains("block-entry--stacked")).toBe(true);
      expect(entry.parentElement!.className).toBe("block-blog-posts__item");
    }
  });

  it("draws a post as an article: image, tags, title, excerpt, then its byline", async () => {
    const { el } = await render(<BlogPosts title="Blog" posts={POSTS} />);
    const [first] = entries(el);
    expect(first!.className).toBe("block-entry block-entry--stacked block-entry--linked");
    const card = first!.firstElementChild!;
    expect(card.className).toBe("card card--default card--padding-none block-entry__card");
    expect([...card.children].map((child) => child.className)).toEqual([
      "block-entry__media",
      "block-entry__body",
    ]);

    const image = card.querySelector<HTMLImageElement>(".block-entry__media > img")!;
    expect(image.className).toBe("block-entry__image");
    expect(image.getAttribute("src")).toBe("editor.jpg");
    expect(image.getAttribute("alt")).toBe("");
    expect(image.getAttribute("width")).toBe("1200");
    expect(image.getAttribute("height")).toBe("675");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(image.getAttribute("decoding")).toBe("async");

    const body = card.querySelector(".block-entry__body")!;
    expect([...body.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-entry__tags",
      "block-entry__title",
      "block-entry__text",
      "block-entry__meta",
    ]);
    expect(
      [...body.querySelectorAll("ul.block-entry__tags > li > .tag")].map((tag) => tag.textContent),
    ).toEqual(["Product", "Release"]);
    expect(body.querySelector(".tag")!.className).toContain("tag--neutral");
    expect(body.querySelector(".tag")!.className).toContain("tag--sm");
    // One level below the section's title.
    const heading = body.querySelector(".block-entry__title")!;
    expect(heading.tagName).toBe("H3");
    expect(heading.className).toBe("block-entry__title text-strong-heading-small");
    expect(body.querySelector("p.block-entry__text")!.textContent).toBe(
      "What changed, and why it took a year.",
    );

    const meta = body.querySelector(".block-entry__meta")!;
    const author = meta.querySelector(".avatar-label.block-entry__author")!;
    expect(author.className).toContain("avatar-label--sm");
    expect(author.querySelector(".avatar-label__name")!.textContent).toBe("Priya Raman");
    expect(author.querySelector(".avatar-label__description")!.textContent).toBe("Head of product");
    expect(author.querySelector("img")!.getAttribute("src")).toBe("priya.jpg");
    const facts = meta.querySelector("p.block-entry__facts")!;
    const time = facts.querySelector("time.block-entry__date")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(time.textContent).toBe("3 March 2026");
    expect(facts.querySelector("span.block-entry__detail")!.textContent).toBe("6 min read");
  });

  it("makes a post with an href one link, its title, and leaves the others plain", async () => {
    const { el } = await render(<BlogPosts title="Blog" posts={POSTS} />);
    const [first, second, third] = entries(el);
    const links = first!.querySelectorAll("a");
    expect(links).toHaveLength(1);
    const link = links[0]!;
    expect(link.parentElement!.classList.contains("block-entry__title")).toBe(true);
    expect(link.getAttribute("href")).toBe("/blog/editor");
    expect(link.textContent).toBe("Shipping the new editor");
    expect(link.classList.contains("block-entry__link")).toBe(true);
    expect(link.classList.contains("btn--link-neutral")).toBe(true);
    expect(link.hasAttribute("data-block-link")).toBe(true);

    // No href: no link, and a date without its machine form is plain text.
    expect(second!.className).toBe("block-entry block-entry--stacked");
    expect(second!.querySelector("a")).toBeNull();
    expect(second!.querySelector(".block-entry__title")!.innerHTML).toBe(
      "Notes from <em>the field</em>",
    );
    expect(second!.querySelector(".block-entry__media")).toBeNull();
    expect(second!.querySelector(".block-entry__tags")).toBeNull();
    expect(second!.querySelector("time")).toBeNull();
    expect(second!.querySelector("span.block-entry__date")!.textContent).toBe("Last week");
    expect(second!.querySelector(".block-entry__detail")).toBeNull();
    // Nothing but a title: no text and no byline.
    expect(
      [...third!.querySelector(".block-entry__body")!.children].map((child) => child.className),
    ).toEqual(["block-entry__title text-strong-heading-small"]);
  });

  it("gives each post of a list a row, in a plain list", async () => {
    const { el } = await render(<BlogPosts title="Blog" variant="list" posts={POSTS} />);
    expect(el.querySelector("section")!.classList.contains("block-blog-posts--list")).toBe(true);
    expect(el.querySelector("ul")!.className).toBe("block-blog-posts__list");
    for (const entry of entries(el)) {
      expect(entry.classList.contains("block-entry--row")).toBe(true);
    }
  });

  it("draws the first post of a featured block large, and the rest as a grid", async () => {
    const { el } = await render(
      <BlogPosts title="Blog" variant="featured" columns={2} posts={POSTS} />,
    );
    expect(el.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-2 block-grid--gap-md block-blog-posts__list",
    );
    const [first, second] = entries(el);
    expect(first!.parentElement!.className).toBe(
      "block-blog-posts__item block-blog-posts__item--featured",
    );
    expect(first!.className).toBe("block-entry block-entry--feature block-entry--linked");
    expect(first!.querySelector(".block-entry__title")!.className).toBe(
      "block-entry__title text-strong-heading-medium",
    );
    expect(second!.parentElement!.className).toBe("block-blog-posts__item");
    expect(second!.className).toBe("block-entry block-entry--stacked");
  });

  it("puts the titles at the section's own level without a section title", async () => {
    const { el, rerender } = await render(
      <BlogPosts aria-label="Posts" headingLevel={3} posts={POSTS} />,
    );
    const section = el.querySelector("section")!;
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".section-header")).toBeNull();
    expect(el.querySelector(".block-entry__title")!.tagName).toBe("H3");
    await rerender(<BlogPosts title="Blog" headingLevel={6} posts={POSTS} />);
    expect(el.querySelector(".block-entry__title")!.tagName).toBe("H6");
  });

  it("shows noPosts in place of an empty list, and a footer under either", async () => {
    const { el, rerender } = await render(
      <BlogPosts title="Blog" posts={[]} noPosts={<p>Nothing published yet.</p>} />,
    );
    const layout = el.querySelector(".block-blog-posts__layout")!;
    expect(layout.querySelector("ul")).toBeNull();
    expect(layout.querySelector(":scope > .block-blog-posts__empty")!.textContent).toBe(
      "Nothing published yet.",
    );
    expect(layout.querySelector(".block-blog-posts__footer")).toBeNull();

    await rerender(<BlogPosts title="Blog" posts={[]} />);
    expect(layout.querySelector(".block-blog-posts__empty")).toBeNull();

    await rerender(
      <BlogPosts title="Blog" posts={POSTS} noPosts="None" footer={<button>Load more</button>} />,
    );
    expect(layout.querySelector(".block-blog-posts__empty")).toBeNull();
    expect([...layout.children].map((child) => child.className.split(" ")[0])).toEqual([
      "section-header",
      "block-grid",
      "block-blog-posts__footer",
    ]);
    expect(layout.querySelector(".block-blog-posts__footer > button")!.textContent).toBe(
      "Load more",
    );
  });

  it("centres its heading, and takes render, a ref, renderLink and a post's own render", async () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    const own = vi.fn();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const { el } = await render(
      <BlogPosts
        ref={ref}
        render={<div />}
        tone="subtle"
        align="center"
        title="Blog"
        renderLink={renderLink}
        posts={[
          POSTS[0]!,
          { title: "Own", render: <button type="button" className="own" onClick={own} />, onClick },
          { title: "Plain" },
        ]}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("block-blog-posts--align-center")).toBe(true);
    expect(root.classList.contains("block-section--subtle")).toBe(true);
    expect(root.querySelector(".section-header")!.className).toContain("section-header--center");

    // renderLink is asked only for the post with no render of its own.
    expect(renderLink).toHaveBeenCalledTimes(1);
    expect(renderLink).toHaveBeenCalledWith(
      expect.objectContaining({ href: "/blog/editor", label: "Shipping the new editor" }),
    );
    const [routed, owned, plain] = entries(el);
    expect(routed!.querySelector("button.router.block-entry__link")).not.toBeNull();
    const link = owned!.querySelector<HTMLButtonElement>("button.own.block-entry__link")!;
    expect(owned!.classList.contains("block-entry--linked")).toBe(true);
    await act(async () => link.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
    expect(plain!.querySelector("a")).toBeNull();
  });

  it("stamps the page's direction on its avatars, and nothing else changes right to left", () => {
    for (const variant of VARIANTS) {
      const ui = <BlogPosts variant={variant} title="Blog" posts={POSTS} footer="More" />;
      const ltr = renderToStaticMarkup(ui);
      const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
      expect(ltr).toContain('dir="ltr"');
      expect(rtl).not.toContain('dir="ltr"');
      expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"'), variant).toBe(ltr);
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of VARIANTS) {
      const ui = <BlogPosts variant={variant} title="Blog" posts={POSTS} footer="More" />;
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
