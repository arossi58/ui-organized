import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type { BlockFeatureSpan, BlockFeatureVariant } from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One feature in a FeatureGrid. */
export interface FeatureItem {
  /** A stable key. Defaults to the title when that is a string. */
  id?: string;
  /** The feature's name, a heading one level below the section's title. */
  title: ReactNode;
  /** A sentence or two on what it does. */
  description?: ReactNode;
  /** An icon, drawn in a FeaturedIcon above the title. */
  icon?: IconName | IconComponent;
  /** An image or component above the text; edge to edge in `cards` and `bento`. */
  media?: ReactNode;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
  /**
   * `bento` only: how far the item stretches, across 2 to 4 columns and down
   * 2 rows. Clamped to `columns`, and to 2 while the grid shows two columns;
   * rows span only once the grid shows all its columns.
   */
  span?: BlockFeatureSpan;
}

export interface FeatureGridProps extends BlockSectionProps, BlockHeadingProps {
  /** The features, in reading order. */
  items: FeatureItem[];
  /** The columns at the grid's widest; it steps down as the section narrows. Defaults to 3. */
  columns?: 2 | 3 | 4;
  /**
   * `plain` sets each feature on the section, `cards` puts each in a Card,
   * and `bento` puts them in Cards that can span columns and rows. Defaults to
   * `plain`.
   */
  variant?: BlockFeatureVariant;
  /** Whether the heading and the features centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Content under the grid, usually a SectionFooter with a link to more. */
  footer?: ReactNode;
  /** A fallback for item actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
