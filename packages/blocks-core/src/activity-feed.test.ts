import { describe, expect, it } from "vitest";
import {
  ACTIVITY_FEED_LABELS,
  ACTIVITY_FEED_SKELETON_ROWS,
  activityFeedGroups,
  activityGroupKey,
  activityHasUnread,
  activityItemCount,
  activityItemMarker,
  activityItemTarget,
  activityItemTone,
  activityUnreadCountLabel,
  blockActivityFeedStyles,
} from "./activity-feed.js";
import type { BlockActivityItemData } from "./collab.js";

const a: BlockActivityItemData = { id: "a", text: "Vinny closed the order", date: "2h" };
const b: BlockActivityItemData = { id: "b", text: "Bobby replied", date: "3h", unread: true };
const c: BlockActivityItemData = { id: "c", text: "Order shipped", date: "Yesterday" };

describe("ActivityFeed", () => {
  it("defaults to a feed, and names the timeline", () => {
    expect(blockActivityFeedStyles()).toBe("block-activity-feed block-activity-feed--feed");
    expect(blockActivityFeedStyles({ variant: "timeline" })).toBe(
      "block-activity-feed block-activity-feed--timeline",
    );
  });

  it("has English defaults that read right for any number", () => {
    expect(ACTIVITY_FEED_LABELS).toEqual({ unread: "Unread", unreadCount: "Unread: {count}" });
    expect(activityUnreadCountLabel(undefined, 1)).toBe("Unread: 1");
    expect(activityUnreadCountLabel(undefined, 12)).toBe("Unread: 12");
    expect(activityUnreadCountLabel("{count} new", 3)).toBe("3 new");
    expect(ACTIVITY_FEED_SKELETON_ROWS).toBe(3);
  });

  it("takes the caller's groups, keyed by id or title", () => {
    const groups = activityFeedGroups(
      [
        { title: "Today", items: [a, b] },
        { id: "y", title: "Yesterday", items: [c] },
      ],
      undefined,
    );
    expect(groups).toEqual([
      { id: "Today", title: "Today", items: [a, b] },
      { id: "y", title: "Yesterday", items: [c] },
    ]);
    expect(activityGroupKey({ title: "Today" })).toBe("Today");
    expect(activityItemCount(groups)).toBe(3);
  });

  it("makes flat items one untitled group, and neither nothing", () => {
    expect(activityFeedGroups(undefined, [a])).toEqual([{ id: "", title: null, items: [a] }]);
    expect(activityFeedGroups(undefined, undefined)).toEqual([]);
    expect(activityFeedGroups(undefined, [])).toEqual([]);
    expect(
      activityFeedGroups(
        [
          { title: "Today", items: [] },
          { title: "Older", items: [a] },
        ],
        undefined,
      ),
    ).toEqual([{ id: "Older", title: "Older", items: [a] }]);
    expect(activityItemCount(activityFeedGroups(undefined, []))).toBe(0);
  });

  it("knows whether anything is unread: the caller's count first, else the items", () => {
    const groups = activityFeedGroups(undefined, [a, b]);
    expect(activityHasUnread(groups)).toBe(true);
    expect(activityHasUnread(activityFeedGroups(undefined, [a, c]))).toBe(false);
    expect(activityHasUnread(groups, 0)).toBe(false);
    expect(activityHasUnread(activityFeedGroups(undefined, [a]), 4)).toBe(true);
    expect(activityHasUnread([])).toBe(false);
  });

  it("starts a feed row with the actor, else the icon, and a timeline row with the icon or a dot", () => {
    const actor = { name: "Vinny Rossi" };
    expect(activityItemMarker("feed", { actor, icon: "bell" })).toBe("avatar");
    expect(activityItemMarker(undefined, { icon: "bell" })).toBe("icon");
    expect(activityItemMarker("feed", {})).toBe("none");
    expect(activityItemMarker("timeline", { actor, icon: "bell" })).toBe("icon");
    expect(activityItemMarker("timeline", { actor })).toBe("dot");
  });

  it("colours a marker by its tone, neutral by default", () => {
    expect(activityItemTone({})).toBe("neutral");
    expect(activityItemTone({ tone: "success" })).toBe("success");
  });

  it("makes an item a link with an href, a button when it can be activated, else text", () => {
    expect(activityItemTarget({ href: "/x" }, false)).toBe("link");
    expect(activityItemTarget({ href: "/x" }, true)).toBe("link");
    expect(activityItemTarget({}, true)).toBe("button");
    expect(activityItemTarget({}, false)).toBe("none");
  });
});
