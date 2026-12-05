import type { ReactElement, ReactNode } from "react";
import type { BlockFooterVariant } from "@ui-organized/blocks-core";
import type { BlockLink, BlockSectionProps, RenderLink } from "../../types.js";

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn {
  /** A stable key. Defaults to the title when that is a string. */
  id?: string;
  /** The column's heading. */
  title: ReactNode;
  /** The column's links, in reading order. */
  links: BlockLink[];
}

export interface FooterProps extends BlockSectionProps {
  /**
   * How the links are laid out: `columns` of links under headings beside the
   * brand, one row of `links` above the legal row (`simple`), or the brand,
   * `links` and legal row all on one row that wraps (`inline`). Defaults to
   * `columns` when you pass `columns`, and `simple` otherwise.
   */
  variant?: BlockFooterVariant;
  /** The logo, the site's name, or both. */
  brand?: ReactNode;
  /** A sentence under the brand on what the site is. Not shown by `inline`. */
  tagline?: ReactNode;
  /**
   * A sign-up form under the tagline, such as a Field, an Input and a Button.
   * Not shown by `inline`.
   */
  newsletter?: ReactNode;
  /** The `columns` variant's links, each column under a heading. */
  columns?: FooterColumn[];
  /** The `simple` and `inline` variants' links, in one row. */
  links?: BlockLink[];
  /** Links to the site elsewhere, such as icon buttons, at the end of the legal row. */
  social?: ReactNode;
  /** The copyright line, at the start of the legal row. */
  legal?: ReactNode;
  /** Links beside the copyright line, such as "Privacy" and "Terms". */
  legalLinks?: BlockLink[];
  /** The nav's accessible name. Defaults to "Footer". */
  navLabel?: string;
  /** The level of each column's heading. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A fallback for links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<footer>`. Its own children are replaced. */
  render?: ReactElement;
}
