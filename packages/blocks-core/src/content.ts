/**
 * Wave 3's content blocks (CollectionHeader, DetailHeader, BlogPosts,
 * Portfolio, Careers, Events, Changelog, LinkPage and PageLoader): their
 * variants, and the data their lists are made of, with every text field a
 * `string`.
 *
 * The same convention as `data.ts`, `showcase.ts` and `forms.ts`: each adapter
 * re-exports these shapes and extends them with its own slot fields and its
 * own way to render a link (BLOCKS.md, "Ports"). Anything that holds markup
 * stays out of here. Blocks do no fetching, sorting, paging or date maths: a
 * date arrives as the text to show, with an optional ISO string for `<time>`.
 */

import type { BlockLinkData, BlockTestimonialAuthorData } from "./data.js";
import type { BlockBannerCountdownData, BlockIconLinkData } from "./showcase.js";

// ── Shared ──────────────────────────────────────────────────────────────────

/** A category a collection is narrowed by, drawn as one tab of a filter. */
export interface BlockCategoryData {
  /** The value the block's `category` names, and an entry's `category` or `categories` hold. */
  id: string;
  /** The filter's visible text. */
  label: string;
}

/** A picture that belongs to an entry: a post's cover, a project's thumbnail. */
export interface BlockImageData {
  src: string;
  /** What the picture shows. Empty when the entry's title already says it. */
  alt: string;
  /** The image's own size, so the page doesn't shift as it loads. */
  width?: number;
  height?: number;
}

/** A label and a value in a row of facts, such as "Client" and "Ottermill". */
export interface BlockMetaItemData {
  label: string;
  value: string;
  /** Makes the value a link. */
  href?: string;
}

// ── CollectionHeader ────────────────────────────────────────────────────────

/** Where a CollectionHeader puts its heading: at the start edge or centred. */
export type BlockCollectionHeaderAlign = "start" | "center";

// ── DetailHeader ────────────────────────────────────────────────────────────

/**
 * How a DetailHeader arranges itself: the text over the media (`stacked`),
 * the text beside the media (`split`), or the text laid over a full-width
 * image (`cover`).
 */
export type BlockDetailHeaderLayout = "stacked" | "split" | "cover";

/** One step of the trail above a DetailHeader's title. The last is the current page. */
export type BlockBreadcrumbData = BlockLinkData;

/** Who wrote or is hosting what a DetailHeader introduces. */
export interface BlockBylineData {
  author: BlockTestimonialAuthorData;
  /** When it was published, as it is shown, such as "3 March 2026". */
  date?: string;
  /** The same date for machines, as an ISO string, for the `<time>` element. */
  dateTime?: string;
  /** A short fact after the date, such as "6 min read". */
  detail?: string;
}

/** A countdown under a DetailHeader's title, to an event's start. The same shape Banner takes. */
export type BlockDetailCountdownData = BlockBannerCountdownData;

// ── BlogPosts ───────────────────────────────────────────────────────────────

/**
 * How a BlogPosts block lays out its posts: equal cards in a grid (`grid`),
 * one row each with the image at the side (`list`), or the first post large
 * with the rest in a grid under it (`featured`).
 */
export type BlockBlogPostsVariant = "grid" | "list" | "featured";

/** The columns a BlogPosts grid shows at its widest. */
export type BlockBlogPostsColumns = 2 | 3;

/** One post. Its title is the link to it. */
export interface BlockBlogPostData {
  /** A stable key. Defaults to the href, then the title. */
  id?: string;
  title: string;
  /** Where the post lives. Without it, the card is not a link. */
  href?: string;
  /** A sentence or two under the title. */
  excerpt?: string;
  image?: BlockImageData;
  /** Short labels above the title, such as its category. Drawn as Tags. */
  tags?: string[];
  author?: BlockTestimonialAuthorData;
  /** When it was published, as it is shown. */
  date?: string;
  /** The same date for machines, as an ISO string. */
  dateTime?: string;
  /** A short fact after the date, such as "6 min read". */
  detail?: string;
}

// ── Portfolio ───────────────────────────────────────────────────────────────

/**
 * How a Portfolio block lays out its projects: equal cells (`grid`) or columns
 * of images at their own heights (`masonry`).
 */
export type BlockPortfolioVariant = "grid" | "masonry";

/** The columns a Portfolio shows at its widest. */
export type BlockPortfolioColumns = 2 | 3;

/** One project. Its title is the link to it. */
export interface BlockPortfolioItemData {
  /** A stable key. Defaults to the href, then the title. */
  id?: string;
  title: string;
  /** Where the case study lives. Without it, the tile is not a link. */
  href?: string;
  /** A line under the title, such as the client or what was done. */
  description?: string;
  image: BlockImageData;
  /** The ids of the categories it belongs to, which the filter narrows by. */
  categories?: string[];
  /** Short labels under the title, such as the year or the discipline. Drawn as Tags. */
  tags?: string[];
}

// ── Careers ─────────────────────────────────────────────────────────────────

/**
 * How a Careers block narrows its openings by department: a row of tabs
 * (`tabs`), a Select (`select`), or not at all (`none`).
 */
export type BlockCareersFilter = "tabs" | "select" | "none";

/** One opening. Its title is the link to it. */
export interface BlockCareersJobData {
  /** A stable key. Defaults to the href, then the title. */
  id?: string;
  title: string;
  /** Where the posting lives. */
  href?: string;
  /** The id of its department, which groups it and which the filter narrows by. */
  department: string;
  /** Where the work is done, such as "Lisbon" or "Remote, Europe". */
  location?: string;
  /** The kind of contract, such as "Full-time". */
  type?: string;
  /** A sentence on the role. */
  description?: string;
  /** Short labels beside the title, such as "New". Drawn as Tags. */
  tags?: string[];
}

// ── Events ──────────────────────────────────────────────────────────────────

/**
 * How an Events block lays out its events: one row each beside a date block
 * (`list`) or a card each (`cards`).
 */
export type BlockEventsVariant = "list" | "cards";

/** The columns an Events block's cards show at their widest. */
export type BlockEventsColumns = 2 | 3;

/** One event. Its title is the link to it. */
export interface BlockEventData {
  /** A stable key. Defaults to the href, then the title and the date. */
  id?: string;
  title: string;
  /** Where the event's page lives. */
  href?: string;
  /** The day's number in the date block, such as "14". */
  day: string;
  /** The month in the date block, short, such as "Mar". */
  month: string;
  /** The whole date and time as it is read out and shown in the details, such as "14 March 2026, 18:00". */
  date: string;
  /** The same moment for machines, as an ISO string, for the `<time>` element. */
  dateTime?: string;
  /** Where it happens, such as "Lisbon studio" or "Online". */
  location?: string;
  /** A sentence or two on the event. */
  description?: string;
  /** A picture. `cards` only. */
  image?: BlockImageData;
  /** Short labels, such as "Workshop" or "Sold out". Drawn as Tags. */
  tags?: string[];
  /** The button beside or under the event, such as "Register". */
  action?: BlockLinkData;
}

// ── Changelog ───────────────────────────────────────────────────────────────

/**
 * How a Changelog block lays out its releases: each beside a rail that holds
 * its version and date (`rail`), or one under another with the version and
 * date as a heading line (`list`).
 */
export type BlockChangelogVariant = "rail" | "list";

/** What kind of change a line in a release is. It picks the Tag's colour. */
export type BlockChangelogChangeType = "added" | "changed" | "fixed" | "removed" | "security";

/** One line in a release. */
export interface BlockChangelogChangeData {
  /** The kind of change, drawn as a Tag whose text is the block's label for that kind. */
  type?: BlockChangelogChangeType;
  /** What changed. */
  text: string;
  /** A link at the end of the line, such as to the pull request. */
  href?: string;
}

/** One release. Each adapter adds a slot for longer prose under the summary. */
export interface BlockChangelogReleaseData {
  /** A stable key and the anchor's id. Defaults to the version. */
  id?: string;
  /** The version, such as "6.4.0". */
  version: string;
  /** When it shipped, as it is shown. */
  date?: string;
  /** The same date for machines, as an ISO string. */
  dateTime?: string;
  /** A headline for the release. */
  title?: string;
  /** A sentence or two under the headline. */
  summary?: string;
  /** A short label beside the version, such as "Latest" or "Breaking". */
  badge?: string;
  changes?: BlockChangelogChangeData[];
}

// ── LinkPage ────────────────────────────────────────────────────────────────

/** One of a LinkPage's stacked links. */
export interface BlockLinkPageItemData extends BlockLinkData {
  /** A line under the label. */
  description?: string;
  /** A registered icon's name, drawn before the label. */
  icon?: string;
  /** Draws the link as the primary button, to mark the one that matters most. */
  featured?: boolean;
}

/** One of the icon links under a LinkPage's stack, such as a social profile. */
export type BlockLinkPageSocialData = BlockIconLinkData;

// ── PageLoader ──────────────────────────────────────────────────────────────

/**
 * What a PageLoader shows while a page loads: a spinner in the middle of its
 * area (`spinner`) or a thin bar along its top edge (`bar`).
 */
export type BlockPageLoaderVariant = "spinner" | "bar";
