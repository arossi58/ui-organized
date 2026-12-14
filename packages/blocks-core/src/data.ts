/**
 * The data a block's lists are made of: its links, features, numbers and
 * footer columns, with every text field a `string`.
 *
 * Defined once here so every adapter takes the same shapes. Each one
 * re-exports them and extends them with its own slot fields: React's
 * `BlockLink`, `FeatureItem`, `MetricItem` and `FooterColumn` widen the text to
 * `ReactNode` and add what only JSX can carry, and a port adds its framework's
 * way of passing a router link or an item's rich content (BLOCKS.md, "Ports").
 * Anything that holds markup stays out of here.
 */

import type { BlockFeatureSpan } from "./layout.js";

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router: each adapter extends this with its own way to render
 * the link as a router link or a button (React's `render` and `renderLink`).
 */
export interface BlockLinkData {
  /** A stable key. Defaults to the label. */
  id?: string;
  /** The visible text. */
  label: string;
  /** A plain `<a href>`. */
  href?: string;
  /** Marks the link as the current page with `aria-current="page"`. */
  current?: boolean;
}

/**
 * One feature in a FeatureGrid. Each adapter extends it with its own slot
 * field for the item's `media`, an image or component above the text: React's
 * `FeatureItem` takes it on the item, and a port per item from the block.
 */
export interface BlockFeatureItemData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** The feature's name, a heading one level below the section's title. */
  title: string;
  /** A sentence or two on what it does. */
  description?: string;
  /** A registered icon's name, drawn in a FeaturedIcon above the title. */
  icon?: string;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLinkData;
  /**
   * `bento` only: how far the item stretches, across 2 to 4 columns and down
   * 2 rows. Clamped to `columns`, and to 2 while the grid shows two columns;
   * rows span only once the grid shows all its columns.
   */
  span?: BlockFeatureSpan;
}

/**
 * One number in a Metrics block, drawn as a Stat. It has no slot fields yet:
 * React's `MetricItem` only widens the text to `ReactNode`, and a port that
 * adds one extends this shape.
 */
export interface BlockMetricItemData {
  /** A stable key. Defaults to the label. */
  id?: string;
  /** What the number measures, such as "Teams on board". */
  label: string;
  /** The number, already formatted for the reader, such as "12,400" or "99.9%". */
  value: string;
  /** How it has moved, already formatted, such as "+18%". */
  delta?: string;
  /** Which way it moved. Draws the arrow, and sets the default sentiment. */
  trend?: "up" | "down" | "flat";
  /**
   * Whether the change is good news. Defaults from `trend`: up is positive,
   * down negative. Set it for a number where up is bad, such as a wait time.
   */
  sentiment?: "positive" | "negative" | "neutral";
  /** What a screen reader hears before the delta. Defaults to "Increase", "Decrease" or "No change". */
  trendLabel?: string;
  /** A line under the number, such as "since launch" or what the delta compares against. */
  description?: string;
}

/**
 * A column of links under a heading, such as "Product" or "Company". An
 * adapter whose links carry more than `BlockLinkData` narrows `links` to its
 * own link type.
 */
export interface BlockFooterColumnData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** The column's heading. */
  title: string;
  /** The column's links, in reading order. */
  links: BlockLinkData[];
}
