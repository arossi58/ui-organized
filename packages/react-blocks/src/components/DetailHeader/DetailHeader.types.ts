import type { MouseEventHandler, ReactElement, ReactNode } from "react";
import type {
  BlockBylineData,
  BlockDetailCountdownData,
  BlockDetailHeaderLayout,
  BlockDetailHeaderMediaPosition,
  BlockMetaItemData,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One step of the trail above the title. The last is the current page. */
export type DetailHeaderBreadcrumb = BlockLink;

/** Who wrote or is hosting the entry, and when. */
export type DetailHeaderByline = BlockBylineData;

/** When the countdown ends, and the units it shows. */
export type DetailHeaderCountdown = BlockDetailCountdownData;

/** A label and a value in the row of facts. */
export interface DetailHeaderMetaItem extends Omit<BlockMetaItemData, "label" | "value"> {
  /** What the value is, such as "Client". */
  label: ReactNode;
  /** The fact itself, such as "Ottermill". */
  value: ReactNode;
  /** Makes the value a plain `<a href>`. Ignored when `render` is set. */
  href?: string;
  /** The element to render the value's link as, such as a router `<Link>`. */
  render?: ReactElement;
  /** Runs when the value's link is followed. */
  onClick?: MouseEventHandler<HTMLElement>;
}

export interface DetailHeaderProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * `stacked` puts the media under the text. `split` puts it beside the text
   * once the section is 45rem wide. `cover` lays the text over the media, on a
   * scrim, in light text whatever the page's mode and the section's `tone`.
   * Defaults to `stacked`.
   */
  layout?: BlockDetailHeaderLayout;
  /** Whether the text starts at the edge or centres. Defaults to `start`. */
  align?: BlockAlign;
  /**
   * The trail back to the entry's collection, from the root to this page. The
   * last is the current page and is never a link. The others link through
   * their own `render`, then `renderLink`, then a plain `<a href>`.
   */
  breadcrumbs?: DetailHeaderBreadcrumb[];
  /** The trail's accessible name. Defaults to "Breadcrumb". */
  breadcrumbLabel?: string;
  /** Short labels above the title, such as the entry's category. Drawn as Tags. */
  tags?: string[];
  /** The entry's title. */
  title: ReactNode;
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The author as an AvatarLabel, then the date and a short fact such as the reading time. */
  byline?: DetailHeaderByline;
  /**
   * A row of facts, each a label over its value: an event's date, place and
   * price, or a case study's client, year and role.
   */
  meta?: DetailHeaderMetaItem[];
  /**
   * A countdown to a moment, such as an event's start, through Timer. It
   * starts once the page has loaded, so the server never renders a time the
   * reader's clock then changes; until then its space is held empty. Show days
   * when the end may be more than a day away: without them the hours wrap at 24.
   */
  countdown?: DetailHeaderCountdown;
  /** Runs when the countdown reaches zero, or on load when it already has. */
  onCountdownComplete?: () => void;
  /** Buttons under the text, such as Register and Share. */
  actions?: ReactNode;
  /**
   * The cover image or video: an `<img>` with its `width` and `height`, or a
   * `<video>`. In `cover` it is cropped to fill the panel.
   */
  media?: ReactNode;
  /** `split` only: the side the media sits on. Defaults to `end`. */
  mediaPosition?: BlockDetailHeaderMediaPosition;
  /** A fallback for breadcrumbs and meta links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
