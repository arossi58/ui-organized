/**
 * BlogPosts: its class recipes, and the search every adapter shares, so a
 * query finds the same posts in all four frameworks. Its posts are drawn as
 * the entry card (`entry.ts`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockBlogPostsColumns, BlockBlogPostsVariant } from "./content.js";
import { entryKey, type BlockEntryLayout, type EntryKeyFields } from "./entry.js";
import { normalizeFilterText } from "./filter.js";

/**
 * A BlogPosts block's root, on top of the section classes: how it lays out its
 * posts, and whether its heading centres or starts at the edge.
 */
export const blockBlogPostsStyles = cva("block-blog-posts", {
  variants: {
    variant: {
      grid: "block-blog-posts--grid",
      list: "block-blog-posts--list",
      featured: "block-blog-posts--featured",
    } satisfies Record<BlockBlogPostsVariant, string>,
    align: {
      start: "block-blog-posts--align-start",
      center: "block-blog-posts--align-center",
    },
  },
  defaultVariants: { variant: "grid", align: "start" },
});

export type BlockBlogPostsVariants = VariantProps<typeof blockBlogPostsStyles>;

/**
 * The layout of the post at `index`: `row` for every post of a `list`,
 * `feature` for the first post of a `featured` block, and `stacked` otherwise.
 */
export function blogPostLayout(
  variant: BlockBlogPostsVariant | undefined,
  index: number,
): BlockEntryLayout {
  if (variant === "list") return "row";
  if (variant === "featured" && index === 0) return "feature";
  return "stacked";
}

/** The columns of a `grid`, and of a `featured` block's rest: `columns`, or three. */
export function blogPostsColumns(columns?: BlockBlogPostsColumns): BlockBlogPostsColumns {
  return columns ?? 3;
}

/** A post's key in its list: its `id`, its `href`, its title, or its place. */
export function blogPostKey(post: EntryKeyFields, index = 0): string {
  return entryKey(post, index);
}

/** The text a post is searched by. Anything that isn't a string is skipped. */
export interface BlogPostSearchFields {
  title?: unknown;
  excerpt?: unknown;
  tags?: readonly string[];
  author?: { name?: unknown };
}

/**
 * Whether a post holds every word of `query` somewhere in its title, its
 * excerpt, its tags or its author's name, ignoring case and accents, as
 * `integrationMatches` does. An empty query matches every post.
 */
export function blogPostMatches(post: BlogPostSearchFields, query?: string | null): boolean {
  const terms = normalizeFilterText(query ?? "")
    .split(" ")
    .filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalizeFilterText(
    [post.title, post.excerpt, ...(post.tags ?? []), post.author?.name]
      .filter((text): text is string => typeof text === "string")
      .join(" "),
  );
  return terms.every((term) => haystack.includes(term));
}

/**
 * The posts `query` leaves, in their own order: what a page passes to
 * BlogPosts when a CollectionHeader's search narrows it. The posts come back
 * as they went in, so an adapter can filter its own richer posts.
 */
export function filterBlogPosts<T extends BlogPostSearchFields>(
  posts: readonly T[],
  query?: string | null,
): T[] {
  return posts.filter((post) => blogPostMatches(post, query));
}
