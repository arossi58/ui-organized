import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockActivityFeedVariant,
  BlockActivityGroupData,
  BlockActivityItemData,
} from "@ui-organized/blocks-core";
import type { RenderLink } from "../../types.js";

/** One thing that happened. */
export interface ActivityFeedItem extends Omit<BlockActivityItemData, "text" | "detail" | "icon"> {
  /**
   * An icon, for an item with no actor or the timeline's marker: its native
   * name in the active library, or an icon component. A port takes the name.
   */
  icon?: IconName | IconComponent;
  /** What happened, as one sentence that names who did it, such as "Vinny closed the order". */
  text: ReactNode;
  /** More about it under the sentence, such as a quoted comment. */
  detail?: ReactNode;
}

/** A run of items under one heading, such as "Today". */
export interface ActivityFeedGroup extends Omit<BlockActivityGroupData, "items"> {
  items: ActivityFeedItem[];
}

/** Grouped items, or one flat list: exactly one of the two. */
export type ActivityFeedContent =
  | {
      /** Items under day headings, newest first. */
      groups: ActivityFeedGroup[];
      items?: never;
    }
  | {
      /** One list with no headings, newest first. */
      items: ActivityFeedItem[];
      groups?: never;
    };

interface ActivityFeedOwnProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** What the feed is, such as "Activity" or "Notifications". It names the section. */
  title: ReactNode;
  /** The title's heading level. A group's title is one below it. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons at the end of the header, such as a link to settings. */
  actions?: ReactNode;
  /** Rows with avatars (`feed`) or a rail of markers (`timeline`). Defaults to `feed`. */
  variant?: BlockActivityFeedVariant;
  /** The hidden word beside an unread item's dot. Defaults to "Unread". */
  unreadLabel?: string;
  /** How many items are unread, drawn as a Tag beside the title. Nothing for none. */
  unreadCount?: number;
  /** The unread count in words, with `{count}` in it. Defaults to "Unread: {count}". */
  unreadCountLabel?: string;
  /**
   * The text of a button in the header that marks everything read. It shows
   * only while something is unread: `unreadCount`, or else any item's `unread`.
   */
  markAllReadLabel?: string;
  /** Runs when "mark all as read" is pressed. Clear the items' `unread` from here. */
  onMarkAllRead?: () => void;
  /**
   * Runs with an item's id when it is followed or pressed. An item with no
   * `href` is a button while this is set.
   */
  onItemActivate?: (id: string) => void;
  /** Shown in place of the list when there is nothing, such as an EmptyState. */
  empty?: ReactNode;
  /** Under the list, such as a "Load more" button. */
  footer?: ReactNode;
  /** Appends skeleton rows and marks the list busy, while more loads. */
  loading?: boolean;
  /** A fallback for item links, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

export type ActivityFeedProps = ActivityFeedOwnProps & ActivityFeedContent;
