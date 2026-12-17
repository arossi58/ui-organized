import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockTeamColumns,
  BlockTeamMemberData,
  BlockTeamVariant,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/**
 * One of a member's links, such as a profile, a site or an email address.
 *
 * With an `icon`, it is drawn as the icon alone, a ghost Button as in a
 * Footer's social links, and its `label` is the link's accessible name, so it
 * is a string. Without one, it is a text link reading `label`.
 */
export type TeamMemberLink =
  | (BlockLink & { icon?: undefined })
  | (Omit<BlockLink, "label"> & {
      /** The link's accessible name, such as "Vinny Rossi on the web". Not drawn. */
      label: string;
      /** The icon drawn in place of the label: a registered name, or an icon component. */
      icon: IconName | IconComponent;
    });

/** One person in a Team block. */
export interface TeamMember extends Omit<BlockTeamMemberData, "role" | "bio" | "links"> {
  /** A stable key. Defaults to the name. */
  id?: string;
  /**
   * The person's name. A string, because the avatar draws its initials from it
   * and a `wall` names each avatar with it.
   */
  name: string;
  /** Their role, such as "Design lead". */
  role?: ReactNode;
  /** A sentence or two about them. `cards` and `list` only. */
  bio?: ReactNode;
  /** A photo's URL. Without one, or until it loads, the avatar shows their initials. */
  avatar?: string;
  /**
   * Their profiles, as icon links when they have an icon. `cards` and `list`
   * draw them all; a `wall` avatar follows the first, when it has an `href` or
   * a `render`; `grid` draws none.
   */
  links?: TeamMemberLink[];
}

export interface TeamProps extends BlockSectionProps, BlockHeadingProps {
  /** The people, in reading order. */
  members: TeamMember[];
  /**
   * `grid` sets a large avatar over each name and role. `cards` puts each
   * person in a Card with their bio and links. `list` gives each a row: who
   * they are, their bio, then their links. `wall` packs the avatars alone,
   * each named in a Tooltip, for a group too big to introduce one by one.
   * Defaults to `grid`.
   */
  variant?: BlockTeamVariant;
  /**
   * Whether the heading, and a wall's avatars, centre or start at the edge.
   * A grid's people are always centred in their cells, and cards and rows
   * always start at the edge. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `grid` and `cards` only: the columns at the widest. A grid goes two
   * across at first, three from sm and these from md; cards step as Grid
   * does. Defaults to 4, or 3 for `cards`.
   */
  columns?: BlockTeamColumns;
  /**
   * A last cell after the people, such as a line on open roles and a link to
   * them, laid out to match the variant: in a Card for `cards`, a row for
   * `list`.
   */
  invite?: ReactNode;
  /** A fallback for member links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
