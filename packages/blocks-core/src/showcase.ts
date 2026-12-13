/**
 * Wave 1's showcase blocks (FeatureTabs, Team, Timeline, Gallery, Banner,
 * Awards and Integrations): their variants, and the data their lists are made
 * of, with every text field a `string`.
 *
 * The same convention as `data.ts`: each adapter re-exports these shapes and
 * extends them with its own slot fields, such as an item's media or logo, and
 * its own way to render a link (BLOCKS.md, "Ports"). Anything that holds
 * markup stays out of here.
 */

import type { BlockLinkData } from "./data.js";
import type { BlockTone } from "./layout.js";

// ── FeatureTabs ─────────────────────────────────────────────────────────────

/**
 * How a FeatureTabs block switches between its features: a row of tabs over
 * one panel of text and media (`tabs`), or an accordion of features beside the
 * open one's media (`accordion`).
 */
export type BlockFeatureTabsVariant = "tabs" | "accordion";

/** One feature in a FeatureTabs block. Each adapter adds the item's media. */
export interface BlockFeatureTabsItemData {
  /** A stable key, and the value the block's `value` names. Defaults to the label. */
  id?: string;
  /** The tab's or the accordion trigger's text. */
  label: string;
  /** A heading in the panel, one level below the section's title. `tabs` only. */
  title?: string;
  /** A sentence or two on the feature. */
  description?: string;
  /** A registered icon's name, drawn beside the label. */
  icon?: string;
  /** A link under the description, such as "See how it works". */
  action?: BlockLinkData;
}

// ── Team ────────────────────────────────────────────────────────────────────

/**
 * How a Team block shows its people: avatar, name and role in a grid
 * (`grid`), each in a Card with a bio and links (`cards`), one row each
 * (`list`), or avatars only, packed tight, named in a tooltip (`wall`).
 */
export type BlockTeamVariant = "grid" | "cards" | "list" | "wall";

/** The columns a Team grid or set of cards shows at its widest. */
export type BlockTeamColumns = 2 | 3 | 4;

/**
 * A link that may be drawn as an icon alone, such as a social profile. Its
 * `label` is then the link's accessible name.
 */
export interface BlockIconLinkData extends BlockLinkData {
  /** A registered icon's name. Drawn in place of the label, which names it. */
  icon?: string;
}

/** One person in a Team block. */
export interface BlockTeamMemberData {
  /** A stable key. Defaults to the name. */
  id?: string;
  /** The person's name. */
  name: string;
  /** Their role, such as "Design lead". */
  role?: string;
  /** A sentence or two about them. `cards` and `list` only. */
  bio?: string;
  /** A photo's URL. Without one, Avatar draws the name's initials. */
  avatar?: string;
  /** Their profiles, drawn as icon links when they have an icon. */
  links?: BlockIconLinkData[];
}

// ── Timeline ────────────────────────────────────────────────────────────────

/**
 * How a Timeline runs: down the page (`vertical`), or across it once the
 * section is 45rem wide and down it below that (`horizontal`).
 */
export type BlockTimelineOrientation = "vertical" | "horizontal";

/** One entry in a Timeline. Each adapter adds the entry's media. */
export interface BlockTimelineItemData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** When it happened, as the reader should see it, such as "Spring 2024". */
  date: string;
  /** The same date for machines, set as the `<time>` element's `datetime`. */
  dateTime?: string;
  /** What happened, a heading one level below the section's title. */
  title: string;
  /** A sentence or two more. */
  description?: string;
  /** A registered icon's name, drawn in the entry's marker on the line. */
  icon?: string;
}

// ── Gallery ─────────────────────────────────────────────────────────────────

/**
 * How a Gallery lays out its images: in equal cells (`grid`), in columns of
 * images at their own heights (`masonry`), or a slide at a time
 * (`carousel`).
 */
export type BlockGalleryVariant = "grid" | "masonry" | "carousel";

/** The columns a Gallery's grid or masonry shows at its widest. */
export type BlockGalleryColumns = 2 | 3 | 4;

/** One image in a Gallery. */
export interface BlockGalleryImageData {
  /** A stable key. Defaults to the src. */
  id?: string;
  /** The image's URL. */
  src: string;
  /** What the image shows, for a screen reader. Empty only for a decorative image. */
  alt: string;
  /** A line under the image, shown in the gallery and the lightbox. */
  caption?: string;
  /** The image's own width and height, so the page reserves its space before it loads. */
  width?: number;
  height?: number;
}

// ── Banner ──────────────────────────────────────────────────────────────────

/**
 * How a Banner sits on the page: a full-width strip (`bar`), a rounded,
 * raised strip inset from the edges (`floating`; where it floats is the
 * page's own CSS), or a card in a section (`card`).
 */
export type BlockBannerVariant = "bar" | "floating" | "card";

/**
 * A Banner's surface: a section's four tones, plus `brand`, the brand fill
 * with its own label colour, for an announcement that should stand out.
 */
export type BlockBannerTone = BlockTone | "brand";

/** A countdown a Banner shows, through Timer. */
export interface BlockBannerCountdownData {
  /** When it ends: an ISO 8601 date-time, or milliseconds since the epoch. */
  to: string | number;
  /** The units to show, in order. Defaults to days, hours, minutes and seconds. */
  parts?: ("days" | "hours" | "minutes" | "seconds")[];
}

// ── Awards ──────────────────────────────────────────────────────────────────

/**
 * How an Awards block shows its awards: badges in cells with the name under
 * each (`grid`), or one row each with the issuer and year (`list`).
 */
export type BlockAwardsVariant = "grid" | "list";

/** The columns an Awards grid shows at its widest. */
export type BlockAwardsColumns = 2 | 3 | 4 | 5 | 6;

/** One award. Each adapter adds the award's logo or badge. */
export interface BlockAwardItemData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** The award, such as "Best developer tool". */
  title: string;
  /** Who gave it. */
  issuer?: string;
  /** When, as the reader should see it, such as "2025". */
  year?: string;
  /** Where to read about it. Makes the whole award a link. */
  href?: string;
}

// ── Integrations ────────────────────────────────────────────────────────────

/**
 * How an Integrations block shows its integrations: logo and name in cells
 * (`grid`), or each in a Card with a description and a link (`cards`).
 */
export type BlockIntegrationsVariant = "grid" | "cards";

/** The columns an Integrations block shows at its widest. */
export type BlockIntegrationsColumns = 2 | 3 | 4;

/** A category integrations can be filtered by. */
export interface BlockIntegrationCategoryData {
  /** The value an integration lists in its `categories`. */
  id: string;
  /** The filter's visible text. */
  label: string;
}

/** One integration. Each adapter adds its logo. */
export interface BlockIntegrationItemData {
  /** A stable key. Defaults to the name. */
  id?: string;
  /** The product it connects to. */
  name: string;
  /** A sentence on what it does. `cards` only. */
  description?: string;
  /** The ids of the categories it belongs to. */
  categories?: string[];
  /** A registered icon's name, drawn in a FeaturedIcon when there is no logo. */
  icon?: string;
  /** Where to read about it or set it up. Makes a `grid` cell a link, and a `cards` card's action. */
  action?: BlockLinkData;
}
