import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type { BlockTimelineItemData, BlockTimelineOrientation } from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** One entry in a Timeline: blocks-core's `BlockTimelineItemData`, its text widened. */
export interface TimelineItem extends Omit<
  BlockTimelineItemData,
  "date" | "title" | "description" | "icon"
> {
  /** A stable key. Defaults to the title when that is a string. */
  id?: string;
  /** When it happened, as the reader should see it, such as "Spring 2024". */
  date: ReactNode;
  /**
   * The same date for machines, such as "2024-04" or "2024-04-12", set as the
   * `<time>` element's `datetime`.
   */
  dateTime?: string;
  /** What happened, a heading one level below the section's title. */
  title: ReactNode;
  /** A sentence or two more. */
  description?: ReactNode;
  /** An icon, drawn in a FeaturedIcon on the line in place of the dot. */
  icon?: IconName | IconComponent;
  /** An image or component under the description, such as a photo of the day. */
  media?: ReactNode;
}

export interface TimelineProps extends BlockSectionProps, BlockHeadingProps {
  /** The entries, in the order they happened. */
  items: TimelineItem[];
  /**
   * `vertical` runs down the column. `horizontal` lays the entries along a
   * line once the section is 45rem wide, scrolling sideways when they don't
   * fit, and runs down the column narrower. Defaults to `vertical`.
   */
  orientation?: BlockTimelineOrientation;
  /**
   * Vertical only: from 45rem, the line runs down the centre and the entries
   * take turns either side of it, the first at the start. Defaults to false.
   */
  alternate?: boolean;
  /**
   * Fade and raise each entry into place as it scrolls into view. Entries
   * already on screen show at once, the page shows them all before its script
   * runs, and a reader who prefers reduced motion sees no movement at all.
   * Defaults to false.
   */
  reveal?: boolean;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /**
   * The name of a horizontal timeline's scrolling row when there is no
   * `title`, which names it otherwise. Defaults to "Timeline".
   */
  label?: string;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
