/**
 * ActivityFeed: a list of things that happened, newest first, grouped by day.
 * Also the body of a notifications panel.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/activity-feed.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockActivityFeedVariant,
  BlockActivityGroupData,
  BlockActivityItemData,
} from "./collab.js";
import type { BlockStatusTone } from "./app.js";
import { blockUnreadLabel } from "./shared.js";

/**
 * An ActivityFeed's root: rows with avatars (`feed`) or a rail of markers
 * (`timeline`). Not a section band, so it carries no section classes.
 */
export const blockActivityFeedStyles = cva("block-activity-feed", {
  variants: {
    variant: {
      feed: "block-activity-feed--feed",
      timeline: "block-activity-feed--timeline",
    } satisfies Record<BlockActivityFeedVariant, string>,
  },
  defaultVariants: { variant: "feed" },
});

export type BlockActivityFeedVariants = VariantProps<typeof blockActivityFeedStyles>;

/** The English defaults of an ActivityFeed's screen-reader labels. */
export const ACTIVITY_FEED_LABELS = {
  /** The hidden word beside an unread item's dot. */
  unread: "Unread",
  /** The unread count's words, beside the title. */
  unreadCount: "Unread: {count}",
} as const;

/** How many skeleton rows a loading ActivityFeed appends. */
export const ACTIVITY_FEED_SKELETON_ROWS = 3;

/**
 * An ActivityFeed's items as groups: the caller's own groups, or its flat
 * `items` as one group with no title (`null`), which the adapters draw as a
 * bare list. Empty groups are dropped, so an empty feed is no groups.
 */
export function activityFeedGroups<Item extends Pick<BlockActivityItemData, "id">>(
  groups:
    | readonly (Omit<BlockActivityGroupData, "items"> & { items: readonly Item[] })[]
    | undefined,
  items: readonly Item[] | undefined,
): { id: string; title: string | null; items: readonly Item[] }[] {
  // A group with nothing in it draws nothing: no heading over an empty list.
  if (groups != null) {
    return groups
      .filter((group) => group.items.length > 0)
      .map((group) => ({ id: activityGroupKey(group), title: group.title, items: group.items }));
  }
  return items != null && items.length > 0 ? [{ id: "", title: null, items }] : [];
}

/** A group's key in a list: its `id`, or its title. */
export function activityGroupKey(group: Pick<BlockActivityGroupData, "id" | "title">): string {
  return group.id ?? group.title;
}

/** How many items the groups hold in all. */
export function activityItemCount(groups: readonly { items: readonly unknown[] }[]): number {
  return groups.reduce((sum, group) => sum + group.items.length, 0);
}

/**
 * Whether there is anything unread, for the "Mark all as read" button: the
 * caller's `unreadCount` when it gives one, which may count items the feed
 * isn't showing, or else any item marked `unread`.
 */
export function activityHasUnread(
  groups: readonly { items: readonly Pick<BlockActivityItemData, "unread">[] }[],
  unreadCount?: number,
): boolean {
  if (unreadCount != null) return unreadCount > 0;
  return groups.some((group) => group.items.some((item) => item.unread === true));
}

/** The unread count's words, such as "Unread: 3". Empty for none, when no count is drawn. */
export function activityUnreadCountLabel(
  template: string = ACTIVITY_FEED_LABELS.unreadCount,
  count: number | undefined,
): string {
  return blockUnreadLabel(template, count);
}

/**
 * What an item is drawn with at its start: in a `feed`, the actor's avatar,
 * else its icon, else nothing; in a `timeline`, its icon or a plain dot.
 */
export function activityItemMarker(
  variant: BlockActivityFeedVariant | undefined,
  item: Pick<BlockActivityItemData, "actor"> & { icon?: unknown },
): "avatar" | "icon" | "dot" | "none" {
  if (variant === "timeline") return item.icon != null ? "icon" : "dot";
  if (item.actor != null) return "avatar";
  return item.icon != null ? "icon" : "none";
}

/** The colour of an item's icon or dot: its `tone`, or neutral. */
export function activityItemTone(item: Pick<BlockActivityItemData, "tone">): BlockStatusTone {
  return item.tone ?? "neutral";
}

/**
 * Whether an item is a link (`href`), a button (`onItemActivate` and no
 * `href`), or plain text.
 */
export function activityItemTarget(
  item: Pick<BlockActivityItemData, "href">,
  activatable: boolean,
): "link" | "button" | "none" {
  if (item.href != null) return "link";
  return activatable ? "button" : "none";
}
