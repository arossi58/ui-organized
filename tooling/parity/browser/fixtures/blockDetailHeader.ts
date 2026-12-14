/**
 * The cases DetailHeader is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a
 * sibling.
 *
 * Text is passed as strings: `eyebrow`, `title` and `description` are text
 * props in the ports, and a fact's `label` and `value` are blocks-core's
 * `BlockMetaItemData` strings. Crumbs are blocks-core's `BlockLinkData` with
 * an `href`. A router link is not in these cases (see `blockMarketing.ts`).
 * The byline's author has no `avatar` URL, so it draws initials and fetches
 * nothing. A block has one tone case at most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. DetailHeader has two:
 *    `actions` (the buttons under the text) and `media` (the cover).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: the block's "is there any media?" has to get the same answer in
 *    every framework, because it decides `block-detail-header--has-media` and,
 *    in `cover`, the body's `data-theme="dark"`.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The trail is the library Breadcrumb's markup with one more class
 * (`block-detail-header__breadcrumbs`), named by `breadcrumbLabel` (default
 * "Breadcrumb"); the last crumb is `span.breadcrumb__current[aria-current=page]`
 * even with an `href`, and an earlier crumb with no `href` is the same span
 * without `aria-current`. Tags are `Tag variant="brand" appearance="subtle"`
 * in a `<ul>`. The byline is `AvatarLabel size="md"`. The facts are a
 * `DescriptionList layout="stacked"`, a value with an `href` drawn through the
 * block's link as `Button intent="link"`.
 *
 * ── The countdown ───────────────────────────────────────────────────────────
 *
 * As Banner's (see `blockBanner.ts`): it reads the clock only once mounted. A
 * static render holds its place with a `Timer size="lg" variant="boxed"` at
 * zero, never started, in `.block-detail-header__placeholder[aria-hidden]`; a
 * mounted one runs a Timer from the time left. So a countdown ending in the
 * far future is deterministic on the server, and in the browser once the
 * Timer's area is excluded. One already over renders a placeholder on the
 * server and nothing at all once mounted.
 */
import type {
  BlockAlign,
  BlockBreadcrumbData,
  BlockBylineData,
  BlockDetailCountdownData,
  BlockDetailHeaderLayout,
  BlockMetaItemData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `media`. */
export type DetailHeaderCaseProps = {
  layout?: BlockDetailHeaderLayout;
  align?: BlockAlign;
  breadcrumbs?: BlockBreadcrumbData[];
  breadcrumbLabel?: string;
  tags?: string[];
  eyebrow?: string;
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  byline?: BlockBylineData;
  meta?: BlockMetaItemData[];
  countdown?: BlockDetailCountdownData;
  mediaPosition?: "start" | "end";
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const TITLE = "Laying out against the container";
const DESCRIPTION = "Why every block steps at its own width.";

export const DETAIL_CRUMBS: BlockBreadcrumbData[] = [
  { label: "Home", href: "/" },
  { label: "Blog", href: "/blog" },
  { label: TITLE, href: "/blog/container" },
];

export const DETAIL_BYLINE: BlockBylineData = {
  author: { name: "Ines Duarte", description: "Design engineer" },
  date: "3 March 2026",
  dateTime: "2026-03-03",
  detail: "6 min read",
};

export const DETAIL_META: BlockMetaItemData[] = [
  { label: "Client", value: "Ottermill", href: "#ottermill" },
  { label: "Year", value: "2026" },
  { label: "Role", value: "Design and build" },
];

/** Far enough off that it never ends during a run. */
export const DETAIL_FAR_FUTURE = "2999-01-01T00:00:00Z";

const MEDIA = { media: "Cover image" };

/** Everything at once, short of a countdown. */
const FULL: DetailHeaderCaseProps = {
  breadcrumbs: DETAIL_CRUMBS,
  tags: ["Guides", "Layout"],
  eyebrow: "Guide",
  title: TITLE,
  description: DESCRIPTION,
  byline: DETAIL_BYLINE,
  meta: DETAIL_META,
  slots: { actions: "Share", ...MEDIA },
};

export const DETAIL_HEADER_CASES: BlockCase<DetailHeaderCaseProps>[] = [
  // The title alone: an h1 in a SectionHeader, and nothing optional.
  { name: "default", props: { title: TITLE } },
  {
    name: "description and eyebrow",
    props: { eyebrow: "Guide", title: TITLE, description: DESCRIPTION },
  },
  { name: "headingLevel/2", props: { title: TITLE, headingLevel: 2 } },
  // A caller's name wins over the title's.
  { name: "aria-label", props: { title: TITLE, "aria-label": "Entry" } },
  { name: "breadcrumbs", props: { title: TITLE, breadcrumbs: DETAIL_CRUMBS } },
  // A crumb with nowhere to go is text, without `aria-current`.
  {
    name: "breadcrumbs, one unlinked, and a label",
    props: {
      title: TITLE,
      breadcrumbLabel: "You are here",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Archive" }, { label: TITLE }],
    },
  },
  { name: "one breadcrumb", props: { title: TITLE, breadcrumbs: [{ label: TITLE }] } },
  // Empty lists draw nothing: no nav, no ul, no dl.
  { name: "empty lists", props: { title: TITLE, breadcrumbs: [], tags: [], meta: [] } },
  { name: "tags", props: { title: TITLE, tags: ["Guides", "Layout"] } },
  { name: "byline", props: { title: TITLE, byline: DETAIL_BYLINE } },
  // No date and no detail: no published line.
  {
    name: "byline, author only",
    props: { title: TITLE, byline: { author: { name: "Ines Duarte" } } },
  },
  {
    name: "byline, date only",
    props: {
      title: TITLE,
      byline: { author: { name: "Ines Duarte" }, date: "3 March 2026" },
    },
  },
  {
    name: "byline, detail only",
    props: { title: TITLE, byline: { author: { name: "Ines Duarte" }, detail: "6 min read" } },
  },
  // The first value is a link, through the block's link helper.
  { name: "meta", props: { title: TITLE, meta: DETAIL_META } },
  { name: "actions", props: { title: TITLE, slots: { actions: "Share" } } },
  // `stacked`: the media after the text, and `--has-media` on the root.
  { name: "media", props: { title: TITLE, slots: MEDIA } },
  { name: "full", props: FULL },
  { name: "layout/split", props: { ...FULL, layout: "split" } },
  {
    name: "layout/split, media start",
    props: { ...FULL, layout: "split", mediaPosition: "start" },
  },
  // `data-theme="dark"` on the body.
  { name: "layout/cover", props: { ...FULL, layout: "cover" } },
  // A cover with nothing to cover: no `data-theme`, no `--has-media`.
  { name: "layout/cover, no media", props: { title: TITLE, layout: "cover", tags: ["Guides"] } },
  // `mediaPosition` writes its class in every layout; only `split` reads it.
  {
    name: "stacked keeps the media class",
    props: { title: TITLE, mediaPosition: "start", slots: MEDIA },
  },
  { name: "align/center", props: { ...FULL, align: "center" } },
  // `data-tone="inverse"` on the root; a cover inside it is still dark.
  { name: "tone/inverse", props: { ...FULL, tone: "inverse" } },
  {
    name: "tone/inverse, cover",
    props: { title: TITLE, tone: "inverse", layout: "cover", slots: MEDIA },
  },
  // Server: a hidden Timer at zero. Mounted: a running Timer, its area excluded.
  {
    name: "countdown",
    props: {
      title: "Systems day",
      countdown: { to: DETAIL_FAR_FUTURE },
      slots: { actions: "Register" },
    },
  },
  {
    name: "countdown, parts, cover",
    props: {
      title: "Systems day",
      layout: "cover",
      countdown: { to: DETAIL_FAR_FUTURE, parts: ["days", "hours"] },
      slots: MEDIA,
    },
  },
  // Already over. Server: the placeholder. Mounted: no countdown at all.
  { name: "countdown, ended", props: { title: "Systems day", countdown: { to: 0 } } },
];
