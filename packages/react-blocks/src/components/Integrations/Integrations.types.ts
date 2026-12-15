import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockIntegrationCategoryData,
  BlockIntegrationItemData,
  BlockIntegrationsColumns,
  BlockIntegrationsVariant,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One integration. */
export interface IntegrationItem extends Omit<
  BlockIntegrationItemData,
  "name" | "description" | "icon" | "action"
> {
  /** A stable key. Defaults to the name when that is a string, and to the item's position otherwise. */
  id?: string;
  /**
   * The product it connects to. The search matches its text, so markup such
   * as a badge beside the name is searched by the words in it.
   */
  name: ReactNode;
  /** `cards` only: a sentence on what it does. The search matches it too. */
  description?: ReactNode;
  /** The ids of the categories it belongs to, from `filter.categories`. */
  categories?: string[];
  /**
   * The product's logo: an `<img>` with an empty `alt`, or an inline SVG. The
   * block sets it to 48px tall, and the name beside it names it.
   */
  logo?: ReactNode;
  /** An icon, drawn in a FeaturedIcon when there is no logo. */
  icon?: IconName | IconComponent;
  /**
   * Where to read about it or set it up. In `grid` the whole tile is this
   * link, named by the integration's name; in `cards` it is the card's link,
   * with its own label.
   */
  action?: BlockLink;
}

/** The category filter: an "all" option, then a segment per category. */
export interface IntegrationsFilter {
  /** The categories, in the order to show them. */
  categories: BlockIntegrationCategoryData[];
  /** The first option's text, which shows every integration, such as "All". */
  allLabel: string;
}

/** The search box. */
export interface IntegrationsSearch {
  /** The box's placeholder, such as "Search integrations". */
  placeholder?: string;
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
}

interface IntegrationsBaseProps extends BlockSectionProps, BlockHeadingProps {
  /** The integrations, in the order to show them. */
  items: IntegrationItem[];
  /**
   * `grid` sets each integration in a tile of logo and name; `cards` puts each
   * in a Card with its description and link. Defaults to `grid`.
   */
  variant?: BlockIntegrationsVariant;
  /**
   * The columns at the widest. Tiles show two across, three from 30rem, and
   * these from 45rem; cards one, two from 30rem, and these as Grid steps them.
   * Defaults to 4, or 3 for `cards`.
   */
  columns?: BlockIntegrationsColumns;
  /** Whether the heading and the controls centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The chosen category's id, or `null` for all of them, controlled. */
  category?: string | null;
  /** The category chosen at first. Defaults to `null`, all of them. */
  defaultCategory?: string | null;
  /** Runs with a category's id, or `null` for all, whenever the filter changes. */
  onCategoryChange?: (category: string | null) => void;
  /** The search text, controlled. */
  query?: string;
  /** The search text at first. Defaults to empty. */
  defaultQuery?: string;
  /** Runs with the search text whenever it changes. */
  onQueryChange?: (query: string) => void;
  /**
   * What a screen reader hears after the filter or the search changes, with
   * `{count}` in place of the number left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /** The filter's accessible name. Defaults to "Category". */
  filterLabel?: string;
  /** A fallback for item actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** No controls, so the list is always whole. */
interface IntegrationsWithoutControls {
  filter?: undefined;
  search?: undefined;
  /** Shown when the filter and the search leave nothing. */
  noResults?: ReactNode;
}

/** A filter, a search box or both, and what to show when they leave nothing. */
interface IntegrationsWithControls {
  /** Shows a category filter over the list, "all" first. */
  filter?: IntegrationsFilter;
  /** Shows a search box beside the filter. */
  search?: IntegrationsSearch;
  /**
   * Shown in place of the list when the filter and the search leave nothing,
   * such as a line and a way to ask for an integration. Required with either.
   */
  noResults: ReactNode;
}

export type IntegrationsProps = IntegrationsBaseProps &
  (IntegrationsWithoutControls | IntegrationsWithControls);
