import type { ReactElement, ReactNode } from "react";
import type {
  BlockBlogPostData,
  BlockBlogPostsColumns,
  BlockBlogPostsVariant,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One post. Its title is the link to it. */
export interface BlogPost
  extends Omit<BlockBlogPostData, "title" | "excerpt">, Pick<BlockLink, "render" | "onClick"> {
  /**
   * A stable key. Defaults to the href, then the title when that is a string,
   * then the post's position.
   */
  id?: string;
  /** The post's title, drawn as a heading one level below the section's. */
  title: ReactNode;
  /** A sentence or two under the title. */
  excerpt?: ReactNode;
  /**
   * Where the post lives. With it, or with `render`, the title is a link that
   * covers the whole card; without either, the card is not a link.
   */
  href?: string;
}

export interface BlogPostsProps extends BlockSectionProps, BlockHeadingProps {
  /** The posts, in the order to show them. The block doesn't sort, page or filter them. */
  posts: BlogPost[];
  /**
   * `grid` sets the posts in equal cards. `list` gives each a row, with the
   * image at the start from 45rem and above the text below it. `featured`
   * draws the first post large, its image beside its text from 45rem, and the
   * rest as a grid. Defaults to `grid`.
   */
  variant?: BlockBlogPostsVariant;
  /**
   * The columns of a `grid`, and of a `featured` block's rest, at the widest:
   * one at first, then as Grid steps them. Defaults to 3.
   */
  columns?: BlockBlogPostsColumns;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Shown in place of the list when `posts` is empty, such as a line and a link. */
  noPosts?: ReactNode;
  /** Under the list, such as a Pagination or a "Load more" button. */
  footer?: ReactNode;
  /** A fallback for posts without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
