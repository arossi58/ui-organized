/**
 * The cases ProfileHeader is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package. `propsOf` comes from
 * `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: every field of `profile` is a text prop in the
 * ports. No case has an `avatar` URL, so each draws initials and no image
 * that would have to load. A detail's icon is a name, `check` or `info`: the
 * names every framework's stub icon set registers. Links are an `href`; a
 * router link is not in these cases (see `blockMarketing.ts`). `as` stands
 * for React's `render`, as in `blockLayout.ts`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. ProfileHeader has three: `cover` (drawn only when `layout`
 * is `cover`), `actions` and `tabs`.
 */
import type {
  BlockAlign,
  BlockProfileAvatarSize,
  BlockProfileData,
  BlockProfileHeaderLayout,
  BlockStatItemData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `cover`, `actions`, `tabs`. */
export type ProfileHeaderCaseProps = {
  profile: BlockProfileData;
  layout?: BlockProfileHeaderLayout;
  headingLevel?: HeadingLevel;
  avatarSize?: BlockProfileAvatarSize;
  stats?: BlockStatItemData[];
  statsLabel?: string;
  align?: BlockAlign;
  tone?: BlockTone;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const VINNY: BlockProfileData = { name: "Vinny Rossi" };

const FULL: BlockProfileData = {
  name: "Vinny Rossi",
  handle: "@vinny",
  description: "Design lead",
  bio: "Keeps the tokens honest and the grids square.",
  badge: "Admin",
  details: [
    { label: "Lisbon", icon: "info" },
    { label: "Joined March 2021" },
    { label: "vinny.example", icon: "check", href: "#site" },
  ],
};

const STATS: BlockStatItemData[] = [
  { label: "Projects", value: "24" },
  { label: "Followers", value: "1,284", href: "#followers" },
  { label: "Following", value: "312" },
];

export const PROFILE_HEADER_CASES: BlockCase<ProfileHeaderCaseProps>[] = [
  // A <header>: an xl avatar with initials, hidden from a screen reader, and an h1.
  { name: "default", props: { profile: VINNY } },
  { name: "handle", props: { profile: { ...VINNY, handle: "@vinny" } } },
  { name: "description", props: { profile: { ...VINNY, description: "Design lead" } } },
  { name: "bio", props: { profile: { ...VINNY, bio: "Keeps the tokens honest." } } },
  // A badge without a tone is neutral.
  { name: "badge", props: { profile: { ...VINNY, badge: "Admin" } } },
  {
    name: "badge, tone",
    props: { profile: { ...VINNY, badge: "Verified", badgeTone: "success" } },
  },
  {
    // Text, text with an icon, a link, and a link with an icon.
    name: "details",
    props: {
      profile: {
        ...VINNY,
        details: [
          { label: "Lisbon" },
          { label: "Joined March 2021", icon: "info" },
          { label: "vinny.example", href: "#site" },
          { label: "Portfolio", icon: "check", href: "#portfolio" },
        ],
      },
    },
  },
  // Two details with one label: keyed by position, so both are drawn.
  {
    name: "details, same label",
    props: { profile: { ...VINNY, details: [{ label: "Lisbon" }, { label: "Lisbon" }] } },
  },
  // An empty list is no list at all.
  { name: "details, empty", props: { profile: { ...VINNY, details: [] } } },
  // A group named "Stats" holding a description list; a figure with an href is a link named for both.
  { name: "stats", props: { profile: VINNY, stats: STATS } },
  { name: "statsLabel", props: { profile: VINNY, stats: STATS, statsLabel: "Activity" } },
  { name: "stats, empty", props: { profile: VINNY, stats: [] } },
  { name: "actions", props: { profile: VINNY, slots: { actions: "Follow" } } },
  { name: "tabs", props: { profile: VINNY, slots: { tabs: "Overview" } } },
  {
    name: "full",
    props: { profile: FULL, stats: STATS, slots: { actions: "Follow", tabs: "Overview" } },
  },
  { name: "headingLevel/2", props: { profile: FULL, headingLevel: 2 } },
  { name: "avatarSize/lg", props: { profile: VINNY, avatarSize: "lg" } },
  // One word draws one initial; a name with more than two, the first and last.
  { name: "initials, one word", props: { profile: { name: "Vinny" } } },
  { name: "initials, three words", props: { profile: { name: "Vinny de Rossi" } } },
  {
    name: "layout/cover",
    props: {
      profile: FULL,
      stats: STATS,
      layout: "cover",
      slots: { cover: "Cover", actions: "Follow", tabs: "Overview" },
    },
  },
  // The layout without a picture keeps its inset and draws no band.
  { name: "layout/cover, no cover", props: { profile: VINNY, layout: "cover" } },
  // A cover given to the plain layout is not drawn.
  { name: "layout/plain, cover ignored", props: { profile: VINNY, slots: { cover: "Cover" } } },
  {
    name: "align/center",
    props: { profile: FULL, stats: STATS, align: "center", slots: { actions: "Follow" } },
  },
  {
    name: "align/center, cover",
    props: { profile: FULL, layout: "cover", align: "center", slots: { cover: "Cover" } },
  },
  { name: "tone/subtle", props: { profile: FULL, tone: "subtle" } },
  {
    name: "tone/inverse",
    props: { profile: FULL, stats: STATS, tone: "inverse", slots: { actions: "Follow" } },
  },
  { name: "tone/none", props: { profile: FULL, tone: "none" } },
  { name: "as/div", props: { profile: VINNY, as: "div" } },
  { name: "aria-label", props: { profile: VINNY, "aria-label": "Profile" } },
];
