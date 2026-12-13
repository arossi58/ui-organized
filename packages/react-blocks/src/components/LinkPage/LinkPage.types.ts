import type { HTMLAttributes, MouseEventHandler, ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockLinkPageItemData,
  BlockLinkPageSocialData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { RenderLink } from "../../types.js";

/** What React adds to a link's data: its own element, and a click handler. */
interface LinkPageLinkExtras {
  /** The element to render instead of `<a href>`, such as a router `<Link>`. */
  render?: ReactElement;
  /** Runs on click, alongside any `onClick` the `render` element has. */
  onClick?: MouseEventHandler<HTMLElement>;
}

/** One of the stacked links: blocks-core's `BlockLinkPageItemData`, its icon widened. */
export interface LinkPageItem extends Omit<BlockLinkPageItemData, "icon">, LinkPageLinkExtras {
  /** An icon before the label. */
  icon?: IconName | IconComponent;
}

/** One of the links under the stack: blocks-core's `BlockLinkPageSocialData`, its icon widened. */
export interface LinkPageSocial extends Omit<BlockLinkPageSocialData, "icon">, LinkPageLinkExtras {
  /** An icon, drawn in place of the label, which then names the link. */
  icon?: IconName | IconComponent;
}

export interface LinkPageProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /**
   * Whose page it is: the page's heading, and the initials the avatar shows
   * without a picture.
   */
  name: string;
  /** A picture's URL, for the avatar. */
  avatar?: string;
  /** A line under the name. */
  description?: ReactNode;
  /**
   * The links, one full-width button each, in the order given: `secondary`,
   * or `primary` for one marked `featured`.
   */
  links: LinkPageItem[];
  /** Links under the stack, such as social profiles: icons alone, each named by its label. */
  socials?: LinkPageSocial[];
  /** At the foot of the page, such as a "Made with" line. */
  footer?: ReactNode;
  /**
   * The page's surface, as a Section's: `default`, `subtle`, `inverse` (the
   * page's other mode) or `none`. Defaults to `default`.
   */
  tone?: BlockTone;
  /**
   * At least as tall as the window, with the column centred in it, for a page
   * that has nothing else on it. False makes it as tall as its content.
   * Defaults to true.
   */
  fill?: boolean;
  /** The name's heading level. Defaults to 1: the name is the page's heading. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The name of the links' navigation landmark. Defaults to "Links". */
  linksLabel?: string;
  /** The name of the list of `socials`. Defaults to "Social profiles". */
  socialsLabel?: string;
  /** A fallback for links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<div>`, such as `<main />`. Its own children are replaced. */
  render?: ReactElement;
}
