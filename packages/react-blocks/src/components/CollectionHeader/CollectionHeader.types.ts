import type { ReactElement, ReactNode } from "react";
import type { BlockCategoryData, BlockCollectionHeaderAlign } from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** The search box. */
export interface CollectionHeaderSearch {
  /** The box's placeholder, such as "Search posts". */
  placeholder?: string;
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
}

interface CollectionHeaderBaseProps extends BlockSectionProps, BlockHeadingProps {
  /** Whether the heading and the controls start at the edge or centre. Defaults to `start`. */
  align?: BlockCollectionHeaderAlign;
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The chosen category's id, or `null` for all of them, controlled. */
  category?: string | null;
  /** The category chosen at first. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Runs with a category's id, or `null` for all, whenever the filter changes. */
  onCategoryChange?: (category: string | null) => void;
  /** Shows a search box beside the filter. The page narrows its own list by the text. */
  search?: CollectionHeaderSearch;
  /** The search text, controlled. */
  query?: string;
  /** The search text at first. Defaults to empty. */
  defaultQuery?: string;
  /** Runs with the search text whenever it changes. */
  onQueryChange?: (query: string) => void;
  /**
   * One highlighted entry, under the heading and above the controls: a
   * BlogPosts with one post, or a card of the page's own.
   */
  featured?: ReactNode;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** No filter. */
interface CollectionHeaderWithoutCategories {
  categories?: undefined;
  allLabel?: string;
}

/** A filter: a tab for every category, after one that shows them all. */
interface CollectionHeaderWithCategories {
  /** The categories the page's list can be narrowed to, in the order to show them. */
  categories: BlockCategoryData[];
  /** The first tab's text, which shows every entry, such as "All". Required with `categories`. */
  allLabel: string;
}

export type CollectionHeaderProps = CollectionHeaderBaseProps &
  (CollectionHeaderWithoutCategories | CollectionHeaderWithCategories);
