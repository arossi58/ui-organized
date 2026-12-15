import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type { BlockFeatureTabsItemData, BlockFeatureTabsVariant } from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One feature in a FeatureTabs block. */
export interface FeatureTabsItem extends Omit<
  BlockFeatureTabsItemData,
  "label" | "title" | "description" | "icon" | "action"
> {
  /**
   * A stable key, and the value `value`, `defaultValue` and `onValueChange`
   * name the item by. Defaults to the label when that is a string, and to the
   * item's position otherwise.
   */
  id?: string;
  /** The tab's, or the accordion trigger's, text. Keep it to a word or two. */
  label: ReactNode;
  /** `tabs` only: a heading over the panel's text, one level below the section's title. */
  title?: ReactNode;
  /** A sentence or two on the feature. */
  description?: ReactNode;
  /** An icon before the label. */
  icon?: IconName | IconComponent;
  /** A link under the description, such as "See how it works". */
  action?: BlockLink;
  /**
   * A picture, video or component showing the feature: beside the text in
   * `tabs`, and in the column beside the list in `accordion` while the item is
   * open. An accordion also shows it in the item's own panel below 45rem, so
   * it is in the document twice; only one copy is displayed at a time.
   */
  media?: ReactNode;
}

export interface FeatureTabsProps extends BlockSectionProps, BlockHeadingProps {
  /** The features, in the order of the tabs or the accordion. */
  items: FeatureTabsItem[];
  /**
   * `tabs` sets a row of tabs over one panel of text and media, the row
   * scrolling when it doesn't fit. `accordion` sets the features in an
   * Accordion, one always open, beside the open one's media. Defaults to
   * `tabs`.
   */
  variant?: BlockFeatureTabsVariant;
  /**
   * The side the media takes once the section is 45rem wide: `end` or
   * `start`. Narrower, a tab's media sits under its text for `end` and over it
   * for `start`. Defaults to `end`.
   */
  mediaPosition?: "start" | "end";
  /** Whether the heading, and the row of tabs, centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The selected item's id, controlled. An id no item has selects the first. */
  value?: string;
  /** The item selected at first. Defaults to the first item. */
  defaultValue?: string;
  /** Runs with the item's id whenever another item is selected. */
  onValueChange?: (value: string) => void;
  /** A fallback for item actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
