import { describe, expect, it } from "vitest";
import {
  blockBlogPostsStyles,
  blockEntryStyles,
  blogPostKey,
  blogPostLayout,
  blogPostMatches,
  blogPostsColumns,
  entryKey,
  filterBlogPosts,
} from "./blog-posts.js";
import type { BlockBlogPostData } from "./content.js";
import * as core from "./index.js";

const POSTS: BlockBlogPostData[] = [
  {
    title: "Shipping the new editor",
    href: "/blog/editor",
    excerpt: "What changed, and why it took a year.",
    tags: ["Product"],
    author: { name: "Priya Raman" },
  },
  {
    id: "cafe",
    title: "Notes from the Café sessions",
    excerpt: "Six conversations with teams who moved over.",
    tags: ["Customers", "Événements"],
    author: { name: "Tomás Quintero" },
  },
  { title: "A plain one" },
];

const titles = (posts: { title: string }[]) => posts.map((post) => post.title);

describe("blockEntryStyles", () => {
  it("defaults to a stacked card that is no link", () => {
    expect(blockEntryStyles()).toBe("block-entry block-entry--stacked");
    expect(blockEntryStyles({ layout: "row", linked: true })).toBe(
      "block-entry block-entry--row block-entry--linked",
    );
    expect(blockEntryStyles({ layout: "feature" })).toBe("block-entry block-entry--feature");
  });

  it("keys an entry by its id, its href, its title, then its place", () => {
    expect(entryKey({ id: "a", href: "/a", title: "A" })).toBe("a");
    expect(entryKey({ href: "/a", title: "A" })).toBe("/a");
    expect(entryKey({ title: "A" })).toBe("A");
    // A title that is markup, in React, is no key.
    expect(entryKey({ title: { type: "b" } }, 4)).toBe("4");
    expect(entryKey({})).toBe("0");
  });
});

describe("BlogPosts", () => {
  it("defaults to a grid, with the heading at the start", () => {
    expect(blockBlogPostsStyles()).toBe(
      "block-blog-posts block-blog-posts--grid block-blog-posts--align-start",
    );
    expect(blockBlogPostsStyles({ variant: "featured", align: "center" })).toBe(
      "block-blog-posts block-blog-posts--featured block-blog-posts--align-center",
    );
  });

  it("has three columns unless told two", () => {
    expect(blogPostsColumns()).toBe(3);
    expect(blogPostsColumns(2)).toBe(2);
  });

  it("lays a list out in rows, and a featured block's first post large", () => {
    expect([0, 1].map((index) => blogPostLayout("grid", index))).toEqual(["stacked", "stacked"]);
    expect([0, 1].map((index) => blogPostLayout(undefined, index))).toEqual(["stacked", "stacked"]);
    expect([0, 1].map((index) => blogPostLayout("list", index))).toEqual(["row", "row"]);
    expect([0, 1, 2].map((index) => blogPostLayout("featured", index))).toEqual([
      "feature",
      "stacked",
      "stacked",
    ]);
  });

  it("keys a post as an entry", () => {
    expect(POSTS.map((post, index) => blogPostKey(post, index))).toEqual([
      "/blog/editor",
      "cafe",
      "A plain one",
    ]);
  });

  it("matches every post for an empty query", () => {
    expect(filterBlogPosts(POSTS, "")).toEqual(POSTS);
    expect(filterBlogPosts(POSTS, "   ")).toEqual(POSTS);
    expect(filterBlogPosts(POSTS, null)).toEqual(POSTS);
    expect(filterBlogPosts(POSTS)).toEqual(POSTS);
  });

  it("searches the title, the excerpt, the tags and the author's name", () => {
    expect(titles(filterBlogPosts(POSTS, "editor"))).toEqual(["Shipping the new editor"]);
    expect(titles(filterBlogPosts(POSTS, "conversations"))).toEqual([
      "Notes from the Café sessions",
    ]);
    expect(titles(filterBlogPosts(POSTS, "product"))).toEqual(["Shipping the new editor"]);
    expect(titles(filterBlogPosts(POSTS, "priya"))).toEqual(["Shipping the new editor"]);
    expect(filterBlogPosts(POSTS, "zzz")).toEqual([]);
  });

  it("ignores case and accents, and wants every word", () => {
    expect(titles(filterBlogPosts(POSTS, "CAFE"))).toEqual(["Notes from the Café sessions"]);
    expect(titles(filterBlogPosts(POSTS, "evenements tomas"))).toEqual([
      "Notes from the Café sessions",
    ]);
    expect(filterBlogPosts(POSTS, "editor tomas")).toEqual([]);
  });

  it("skips text that isn't a string, and hands the posts back as they came", () => {
    const rich = [
      { title: { markup: true }, excerpt: "About the editor", extra: 1 },
      { title: "Editor", author: { name: 7 } },
    ];
    expect(blogPostMatches(rich[0]!, "markup")).toBe(false);
    const found = filterBlogPosts(rich, "editor");
    expect(found).toEqual(rich);
    expect(found[0]).toBe(rich[0]);
  });

  it("is exported from the package", () => {
    expect(core.filterBlogPosts).toBe(filterBlogPosts);
    expect(core.blockEntryStyles).toBe(blockEntryStyles);
    expect(core.blockBlogPostsStyles).toBe(blockBlogPostsStyles);
  });
});
