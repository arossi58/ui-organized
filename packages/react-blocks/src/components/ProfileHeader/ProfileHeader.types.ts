import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockProfileAvatarSize,
  BlockProfileData,
  BlockProfileHeaderLayout,
  BlockStatItemData,
} from "@ui-organized/blocks-core";
import type { BlockAlign, BlockLink, BlockTone, RenderLink } from "../../types.js";

/** One short fact under a profile's bio, such as a place or a joined date. */
export interface ProfileHeaderDetail extends Pick<BlockLink, "href" | "render" | "onClick"> {
  /** The fact, as it is shown. With an `href` or a `render`, the link's text. */
  label: string;
  /** An icon before it: a registered name, or an icon component. Decoration. */
  icon?: IconName | IconComponent;
}

/** One figure under a profile, such as "Followers" and "1,284". */
export interface ProfileHeaderStat
  extends BlockStatItemData, Pick<BlockLink, "render" | "onClick"> {}

/** Who a ProfileHeader shows. */
export interface ProfileHeaderProfile extends Omit<
  BlockProfileData,
  "name" | "description" | "bio" | "details"
> {
  /** Their name, as the header's heading. */
  name: ReactNode;
  /**
   * The name as plain text, which the avatar draws its initials from. Give it
   * when `name` is more than text; without it, the words in `name` are used.
   */
  nameText?: string;
  /** Their role, team or company, under the name. */
  description?: ReactNode;
  /** A sentence or two about them. */
  bio?: ReactNode;
  /** Short facts in a row, such as a place or a joined date. */
  details?: ProfileHeaderDetail[];
}

export interface ProfileHeaderProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Who the header shows: a name, and whatever else is known of them. */
  profile: ProfileHeaderProfile;
  /**
   * `plain` is the avatar beside the name. `cover` puts `cover` across the
   * top, with the avatar riding up over its lower edge. Defaults to `plain`.
   */
  layout?: BlockProfileHeaderLayout;
  /**
   * `cover` only: what fills the band across the top, such as an image or a
   * gradient. It is cropped to the band. Decoration unless it carries its own
   * alternative text.
   */
  cover?: ReactNode;
  /** The name's heading level. Defaults to 1, since a profile's name is usually its page's title. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The avatar's size: 48px (`lg`) or 64px (`xl`). Defaults to `xl`. */
  avatarSize?: BlockProfileAvatarSize;
  /** Figures under the profile, such as followers and posts. A figure with an `href` is a link. */
  stats?: ProfileHeaderStat[];
  /** The stats' accessible name. Defaults to "Stats". */
  statsLabel?: string;
  /** Buttons beside the name, such as Follow, Message or a menu. */
  actions?: ReactNode;
  /**
   * The page's own Tabs list, at the header's foot with nothing under it, so
   * the tabs' rule is the header's lower edge.
   */
  tabs?: ReactNode;
  /**
   * Whether everything starts at the edge, the actions at the far end of the
   * name's row (`start`), or sits in one centred column (`center`). Defaults
   * to `start`.
   */
  align?: BlockAlign;
  /**
   * The header's surface, as a Section's. On the page's own surface (`default`
   * and `none`) a plain header has no inset, so it lines up with the page
   * under it; `subtle`, `inverse` and any header with a cover are inset.
   * Defaults to `default`.
   */
  tone?: BlockTone;
  /** A fallback for detail and stat links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<header>`. Its own children are replaced. */
  render?: ReactElement;
}
