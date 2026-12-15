import type { ReactElement, ReactNode } from "react";
import type {
  BlockCategoryData,
  BlockGalleryAspectRatio,
  BlockPortfolioColumns,
  BlockPortfolioItemData,
  BlockPortfolioVariant,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One project. Its title is the link to it. */
export interface PortfolioItem
  extends
    Omit<BlockPortfolioItemData, "title" | "description">,
    Pick<BlockLink, "render" | "onClick"> {
  /**
   * A stable key. Defaults to the href, then the title when that is a string,
   * then the project's position.
   */
  id?: string;
  /** The project's name, drawn as a heading one level below the section's. */
  title: ReactNode;
  /** A line under the title, such as the client or what was done. */
  description?: ReactNode;
  /**
   * Where the case study lives. With it, or with `render`, the title is a link
   * that covers the whole card; without either, the card is not a link.
   */
  href?: string;
}

/** The category filter: an "all" tab, then a tab per category. */
export interface PortfolioFilter {
  /** The categories, in the order to show them. */
  categories: BlockCategoryData[];
  /** The first tab's text, which shows every project, such as "All work". */
  allLabel: string;
}

interface PortfolioBaseProps extends BlockSectionProps, BlockHeadingProps {
  /** The projects, in the order to show them. */
  items: PortfolioItem[];
  /**
   * `grid` sets the projects in equal cells, each image cropped to
   * `aspectRatio`. `masonry` flows them down columns, each image at its own
   * shape. Defaults to `grid`.
   */
  variant?: BlockPortfolioVariant;
  /**
   * The columns at the widest: one at first, two from 30rem, and three from
   * 60rem. Defaults to 3.
   */
  columns?: BlockPortfolioColumns;
  /** `grid` only: the shape each image is cropped to. Defaults to `landscape`, 4:3. */
  aspectRatio?: BlockGalleryAspectRatio;
  /** Whether the heading and the filter centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The chosen category's id, or `null` for all of them, controlled. */
  category?: string | null;
  /** The category chosen at first. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Runs with a category's id, or `null` for all, whenever the filter changes. */
  onCategoryChange?: (category: string | null) => void;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /**
   * What a screen reader hears after the filter changes, with `{count}` in
   * place of the number left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /** A fallback for projects without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** No filter, so the list is always whole. */
interface PortfolioWithoutFilter {
  filter?: undefined;
  /** Shown in place of the list when there is nothing to show. */
  noResults?: ReactNode;
}

/** A filter, and what to show when it leaves nothing. */
interface PortfolioWithFilter {
  /** Shows a category filter over the list, "all" first. */
  filter: PortfolioFilter;
  /**
   * Shown in place of the list when the chosen category holds nothing, such
   * as a line and a way back to all of them. Required with `filter`.
   */
  noResults: ReactNode;
}

export type PortfolioProps = PortfolioBaseProps & (PortfolioWithoutFilter | PortfolioWithFilter);
