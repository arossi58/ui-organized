/**
 * The cases BlogPosts is compared in, shared by the SSR spec
 * (`src/cases/BlogPosts.tsx`) and the browser scenarios. Playwright loads the
 * scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package.
 *
 * Text is passed as strings, and a post's link as its `href`. A router link
 * (React's `render` and `renderLink`) and an `onClick` are not in these cases:
 * every framework overrides a link its own way, so the ports' unit tests cover
 * it. A block has one tone case at most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. BlogPosts has three:
 *    `actions` (beside the heading), `noPosts` (in place of an empty list) and
 *    `footer` (under the list).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - BlogPosts has no per-item rich field: a post's title and excerpt are
 *    text, its image and its author's avatar are URLs.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Each post is the entry card (`blockEntryStyles`, with `blogPostLayout` for
 * its layout): a library Card with `padding="none"`, Tags that are `neutral`,
 * `subtle` and `sm`, and an AvatarLabel that is `sm`, with the author's
 * `description` and `avatar`. A post with an `href` has its title as the
 * block's link Button (`link-neutral`) with the class `block-entry__link`. A
 * date with a `dateTime` is a `<time>`; one without is a `<span>`. The avatars
 * here have no URL, so each draws initials and no image is fetched.
 */
import type {
  BlockAlign,
  BlockBlogPostData,
  BlockBlogPostsColumns,
  BlockBlogPostsVariant,
  BlockImageData,
  BlockPadding,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`, `noPosts`, `footer`. */
export type BlogPostsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  posts: BlockBlogPostData[];
  variant?: BlockBlogPostsVariant;
  columns?: BlockBlogPostsColumns;
  align?: BlockAlign;
  tone?: BlockTone;
  padding?: BlockPadding;
  width?: BlockWidth;
  "aria-label"?: string;
  slots?: ParitySlots;
};

/** A flat 16:9 picture of one colour, as a data URI. */
const cover = (fill: string, alt = ""): BlockImageData => ({
  src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900'%3E%3Crect width='1600' height='900' fill='%23${fill}'/%3E%3C/svg%3E`,
  alt,
  width: 1600,
  height: 900,
});

/** Linked, with every field. */
const RELEASES: BlockBlogPostData = {
  title: "What a year of weekly releases taught us",
  href: "#weekly-releases",
  excerpt: "Fifty-two releases, three rollbacks, and one checklist.",
  image: cover("f3d9c6"),
  tags: ["Engineering", "Process"],
  author: { name: "Maya Okafor", description: "Head of engineering" },
  date: "3 March 2026",
  dateTime: "2026-03-03",
  detail: "6 min read",
};

/** An id, an image with alt text, one tag, and a date with no machine form. */
const PLANNING: BlockBlogPostData = {
  id: "planning",
  title: "A calmer way to plan the quarter",
  href: "#plan-the-quarter",
  excerpt: "One page, four questions, and a short meeting.",
  image: cover("cfe3f1", "A wall calendar"),
  tags: ["Planning"],
  author: { name: "Jonas Lindqvist" },
  date: "Last week",
};

/** No link, no image and no author: a date and a detail alone. */
const SEARCH: BlockBlogPostData = {
  title: "Search now reads the way you type",
  excerpt: "Misspellings and accents find it too.",
  date: "12 February 2026",
  dateTime: "2026-02-12",
  detail: "3 min read",
};

/** A title and a link, and nothing else. */
const BARE: BlockBlogPostData = { title: "Dark mode, a year on", href: "#dark-mode" };

/** An author and no date; a detail and no date. */
const BYLINE: BlockBlogPostData = {
  title: "How we write a changelog people read",
  href: "#changelog",
  image: cover("cdc7e8"),
  author: { name: "Priya Raman" },
  detail: "5 min read",
};

export const BLOG_POSTS: BlockBlogPostData[] = [RELEASES, PLANNING, SEARCH, BARE, BYLINE];

const HEADING = {
  eyebrow: "Blog",
  title: "Notes from the team",
  description: "What we shipped and what we learned.",
};

export const BLOG_POSTS_CASES: BlockCase<BlogPostsCaseProps>[] = [
  { name: "default", props: { ...HEADING, posts: BLOG_POSTS } },
  { name: "variant/list", props: { ...HEADING, variant: "list", posts: BLOG_POSTS } },
  { name: "variant/featured", props: { ...HEADING, variant: "featured", posts: BLOG_POSTS } },
  { name: "columns/2", props: { title: "Blog", columns: 2, posts: BLOG_POSTS } },
  {
    name: "variant/featured, columns/2",
    props: { title: "Blog", variant: "featured", columns: 2, posts: BLOG_POSTS },
  },
  // A featured block whose first post has no image or link.
  {
    name: "variant/featured, plain first post",
    props: { title: "Blog", variant: "featured", posts: [SEARCH, RELEASES, PLANNING] },
  },
  { name: "one post", props: { title: "Blog", posts: [RELEASES] } },
  {
    name: "align/center, actions",
    props: { ...HEADING, align: "center", posts: BLOG_POSTS, slots: { actions: "All posts" } },
  },
  {
    name: "footer",
    props: { title: "Blog", posts: [RELEASES, PLANNING], slots: { footer: "Load more" } },
  },
  {
    name: "no posts",
    props: { title: "Blog", posts: [], slots: { noPosts: "Nothing published yet" } },
  },
  // Empty with no `noPosts`: the heading and the footer alone.
  { name: "no posts, footer", props: { title: "Blog", posts: [], slots: { footer: "Subscribe" } } },
  // A list that isn't empty never shows `noPosts`.
  {
    name: "noPosts unused",
    props: { title: "Blog", posts: [BARE], slots: { noPosts: "Nothing published yet" } },
  },
  // No title: no SectionHeader, and the posts' titles are h2.
  { name: "no title", props: { "aria-label": "Posts", posts: BLOG_POSTS } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, posts: BLOG_POSTS } },
  // The posts' titles stop at h6.
  { name: "headingLevel/6", props: { title: "Blog", headingLevel: 6, posts: [RELEASES] } },
  {
    name: "tone/inverse",
    props: { tone: "inverse", variant: "list", title: "Keep reading", posts: BLOG_POSTS },
  },
  {
    name: "padding/sm, width/md",
    props: { padding: "sm", width: "md", title: "Blog", posts: [RELEASES, PLANNING] },
  },
];
