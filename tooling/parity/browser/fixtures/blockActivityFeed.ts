/**
 * The cases ActivityFeed is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title` and `description` are text props in the
 * ports, and an item's `text` and `detail` are strings in its data (React
 * takes nodes there; the cases never pass one). An item's `icon` is a name
 * from the stub icon set (`check`, `info`, `x`). A person has a name and no
 * avatar URL, so every Avatar draws its initials without waiting on an image.
 * The feed takes no `tone`: it sits in the page's own surface.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. ActivityFeed has three:
 *    `actions` (after mark all read, at the header's end), `empty` (what
 *    stands in for an empty feed) and `footer`.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: the block's "is there a footer?" has to get the same answer in
 *    every framework.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── Callbacks ───────────────────────────────────────────────────────────────
 *
 * `activatable: true` is the fixture's to read too: it passes the block an
 * item-activate callback that does nothing (React's `onItemActivate`, each
 * port's own spelling), which is what turns an item without an `href` into a
 * button. Without it, such an item is plain text. Mark all read needs no
 * callback to show: `markAllReadLabel` and something unread are enough.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Groups come from blocks-core's `activityFeedGroups`: flat `items` are one
 * untitled group drawn as `div.block-activity-feed__ungrouped > ul`, a titled
 * group is a `section` named by its `h{level+1}`, and an empty group or feed
 * draws no list at all. The group heading's id is the title's id plus
 * `-group-<index>`.
 *
 * A row's marker is `activityItemMarker`'s: the Avatar (`sm`, `alt=""`,
 * `aria-hidden`), the library FeaturedIcon (`sm`, variant = the tone), or in
 * the timeline the Timeline block's own marker (`block-timeline__marker`,
 * holding the FeaturedIcon or `span.block-timeline__dot`). The sentence is
 * the target (`activityItemTarget`): a link-neutral Button link with
 * `block-activity-feed__link`, or that Button as a button, or the text alone.
 *
 * The unread count is the library Tag (`brand`, `solid`, `sm`) beside the
 * heading, never inside it: the number `aria-hidden`, then the words
 * (`activityUnreadCountLabel`) visually hidden. Loading appends three rows of
 * a circle Skeleton (32 by 32) and a two-line text Skeleton, and marks the
 * body `aria-busy`.
 */
import type { BlockActivityFeedVariant, BlockActivityItemData } from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

export type ParityActivityItem = BlockActivityItemData;

/** Slots: `actions`, `empty`, `footer`. */
export type ActivityFeedCaseProps = {
  title: string;
  headingLevel?: HeadingLevel;
  description?: string;
  variant?: BlockActivityFeedVariant;
  groups?: { id?: string; title: string; items: ParityActivityItem[] }[];
  items?: ParityActivityItem[];
  unreadLabel?: string;
  unreadCount?: number;
  unreadCountLabel?: string;
  markAllReadLabel?: string;
  loading?: boolean;
  /** The fixture's to read: pass an item-activate callback that does nothing. */
  activatable?: boolean;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };

/** One of each marker and target, with every optional field somewhere. */
export const ACTIVITY_ITEMS: ParityActivityItem[] = [
  {
    id: "a1",
    actor: vinny,
    text: "Vinny Rossi closed task 42",
    date: "10 minutes ago",
    dateTime: "2026-03-06T14:20:00Z",
    href: "#task-42",
    unread: true,
  },
  {
    id: "a2",
    actor: bobby,
    text: "Bobby Baccalieri commented on the plan",
    detail: "Can we move the review to Friday?",
    date: "2 hours ago",
    href: "#plan",
  },
  // No machine date: a `time` with no `datetime`. No target: plain text.
  { id: "a3", icon: "check", tone: "success", text: "The export is ready", date: "3 hours ago" },
  { id: "a4", icon: "info", text: "A new member joined", date: "Yesterday", unread: true },
];

/** No markers and no links: the timeline's dots in every tone. */
const HISTORY: ParityActivityItem[] = [
  { id: "h1", icon: "check", tone: "success", text: "Delivered", date: "6 March, 14:02" },
  { id: "h2", tone: "info", text: "On its way", date: "6 March, 08:15" },
  {
    id: "h3",
    tone: "caution",
    text: "Address checked",
    detail: "A number was missing.",
    date: "5 March",
  },
  { id: "h4", tone: "error", text: "First attempt failed", date: "4 March" },
  { id: "h5", text: "Placed", date: "3 March" },
];

const GROUPS = [
  { title: "Today", items: ACTIVITY_ITEMS.slice(0, 2) },
  { id: "earlier", title: "Earlier", items: ACTIVITY_ITEMS.slice(2) },
];

const TITLE = { title: "Activity" };

export const ACTIVITY_FEED_CASES: BlockCase<ActivityFeedCaseProps>[] = [
  { name: "default", props: { ...TITLE, items: ACTIVITY_ITEMS } },
  { name: "groups", props: { ...TITLE, groups: GROUPS } },
  // An empty group draws nothing; the other keeps index 1 for its heading id.
  {
    name: "groups, one empty",
    props: { ...TITLE, groups: [{ title: "Today", items: [] }, GROUPS[1]!] },
  },
  { name: "headingLevel/3", props: { ...TITLE, headingLevel: 3, groups: GROUPS } },
  {
    name: "description",
    props: { ...TITLE, description: "What your team did this week.", items: ACTIVITY_ITEMS },
  },
  // The count, its words, and mark all read.
  {
    name: "unread",
    props: {
      ...TITLE,
      items: ACTIVITY_ITEMS,
      unreadCount: 2,
      markAllReadLabel: "Mark all as read",
    },
  },
  {
    name: "unread labels",
    props: {
      ...TITLE,
      items: ACTIVITY_ITEMS,
      unreadCount: 12,
      unreadLabel: "New",
      unreadCountLabel: "{count} new",
      markAllReadLabel: "Mark all as read",
    },
  },
  // Nothing unread: no mark all read, though its label is given.
  {
    name: "nothing unread",
    props: {
      ...TITLE,
      items: ACTIVITY_ITEMS.map((item) => ({ ...item, unread: false })),
      unreadCount: 0,
      markAllReadLabel: "Mark all as read",
    },
  },
  { name: "activatable", props: { ...TITLE, items: ACTIVITY_ITEMS, activatable: true } },
  { name: "variant/timeline", props: { ...TITLE, variant: "timeline", items: HISTORY } },
  // A timeline item with an actor and no icon draws a dot, not the avatar.
  {
    name: "variant/timeline, actors",
    props: { ...TITLE, variant: "timeline", items: ACTIVITY_ITEMS },
  },
  { name: "loading", props: { ...TITLE, items: ACTIVITY_ITEMS.slice(0, 1), loading: true } },
  { name: "loading, empty", props: { ...TITLE, items: [], loading: true } },
  { name: "empty", props: { ...TITLE, items: [], slots: { empty: "Nothing yet." } } },
  // Empty with no words for it: an empty body.
  { name: "empty, no words", props: { ...TITLE, items: [] } },
  {
    name: "actions and footer",
    props: {
      ...TITLE,
      items: ACTIVITY_ITEMS,
      markAllReadLabel: "Mark all as read",
      slots: { actions: "Settings", footer: "View all" },
    },
  },
  {
    name: "aria-label",
    props: { ...TITLE, "aria-label": "Recent activity", items: ACTIVITY_ITEMS },
  },
];
