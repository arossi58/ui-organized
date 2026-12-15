import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockBannerCountdownData,
  BlockBannerTone,
  BlockBannerVariant,
} from "@ui-organized/blocks-core";
import type { BlockLink, BlockWidth, RenderLink } from "../../types.js";

/**
 * A Banner's surface: a section's four tones, plus `brand`, the brand fill
 * with its own label colour, which the link, the timer and the dismiss button
 * take too.
 */
export type BannerTone = BlockBannerTone;

/** When a Banner's countdown ends, and the units it shows. */
export type BannerCountdown = BlockBannerCountdownData;

export interface BannerProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /**
   * `bar` is a full-width strip, for the top of the page. `floating` is a
   * rounded, raised strip; where it floats is the page's own CSS, such as
   * `position: fixed` at the foot of the window. `card` sits between sections,
   * or inside one, in a rounded panel. Defaults to `bar`.
   */
  variant?: BlockBannerVariant;
  /**
   * The banner's surface: the page's (`default`), its secondary (`subtle`),
   * the other mode's (`inverse`), none (`none`), or the brand fill (`brand`).
   * Defaults to `default`.
   */
  tone?: BannerTone;
  /**
   * A few words before the message: bold in a `bar` or `floating` banner, and
   * a heading over it in a `card`.
   */
  title?: ReactNode;
  /** The announcement: a sentence, set as one paragraph, with any links inline. */
  message: ReactNode;
  /** An icon before the text. In a `card`, drawn in a FeaturedIcon. */
  icon?: IconName | IconComponent;
  /** A link after the message, such as "Read the release notes". */
  action?: BlockLink;
  /** A fallback for the action without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /**
   * Show a button that hides the banner. Remembering that it was dismissed, so
   * it stays hidden on the next page, is the caller's: do it in `onDismiss`.
   * Defaults to false.
   */
  dismissible?: boolean;
  /** Runs when the dismiss button is pressed, as the banner hides itself. */
  onDismiss?: () => void;
  /** The dismiss button's name. Defaults to "Dismiss". */
  dismissLabel?: string;
  /**
   * A countdown after the message, through Timer. It starts once the page has
   * loaded, so the server never renders a time the reader's clock then
   * changes; until then its space is held empty. Show days when the end may
   * be more than a day away: without them the hours wrap at 24.
   */
  countdown?: BannerCountdown;
  /**
   * Runs when the countdown reaches zero, or on load when it already has. Swap
   * the message (and drop the countdown) here.
   */
  onCountdownComplete?: () => void;
  /** `card` only: the widest the card gets, as a Section's column. Defaults to `lg`. */
  width?: BlockWidth;
  /** `card` only: the title's heading level. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * names it. Defaults to "Announcement".
   */
  regionLabel?: string;
  /** The element to render instead of `<div>`. Its own children are replaced. */
  render?: ReactElement;
}
