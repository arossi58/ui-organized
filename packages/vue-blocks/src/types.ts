import type { Component } from "vue";
import type { IconComponent, IconName } from "@ui-organized/vue";
import type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFeatureItemData,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockLinkData,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

export type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFeatureItemData,
  BlockFeatureSpan,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockLinkData,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

/** A title's heading level. */
export type BlockHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router or call analytics: give the block a `linkAs` (such as
 * `RouterLink`) and the link a `to`, and wire tracking through `onClick`.
 */
export interface BlockLink extends BlockLinkData {
  /**
   * Where the block's `linkAs` goes, such as `"/pricing"` or
   * `{ name: "pricing" }`. A link without one, or in a block without a
   * `linkAs`, is a plain `<a href>`.
   */
  to?: string | object;
  /** Runs on click, alongside any click handler `linkAs` has. */
  onClick?: (event: MouseEvent) => void;
}

/**
 * A router link component that renders the block's links that have a `to`,
 * such as `RouterLink` or `NuxtLink`. It is given the link's `to`, and the
 * Button's classes and attributes land on the element it renders.
 */
export type BlockLinkAs = string | Component;

/**
 * The props every block's root section takes. Other attributes, `class`
 * included, fall through to the root element.
 */
export interface BlockSectionProps {
  /**
   * The section's surface. `inverse` takes the page's other mode (dark on a
   * light page) for the section and everything in it. `none` paints no surface,
   * so the section sits on the page's own background. Defaults to `default`.
   */
  tone?: BlockTone;
  /**
   * Vertical padding; each step grows when the section is 45rem or wider.
   * Defaults to `md`. A page can give a step its own value, at every width,
   * with `--block-padding-sm`, `-md` or `-lg` (`BLOCK_HOOKS`).
   */
  padding?: BlockPadding;
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
}

/**
 * The heading props blocks share. Buttons or links beside or under the
 * heading go in the block's `actions` slot.
 */
export interface BlockHeadingProps {
  /** A word or two above the title naming the section's topic, such as "Pricing". */
  eyebrow?: string;
  /** The section's title. */
  title?: string;
  /** A sentence or two under the title. */
  description?: string;
  /** The title's heading level. */
  headingLevel?: BlockHeadingLevel;
}

/** Slot: the default, the section's content. */
export interface SectionProps extends BlockSectionProps {
  /** The element to render instead of `<section>`, such as `"footer"` or `"aside"`. */
  as?: string;
}

/** Slot: the default, the column's content. */
export interface ContainerProps {
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
  /** The element to render instead of `<div>`, such as `"section"`. */
  as?: string;
}

/** Slot: the default, the cells. */
export interface GridProps {
  /**
   * Columns at the widest. Narrower containers get fewer: 3 is two from 30rem
   * and three from 45rem; 4 is two from 30rem and four from 60rem; 2 is two
   * from 45rem. Defaults to 3.
   */
  columns?: BlockGridColumns;
  /** The space between cells: 24px (`md`) or 32px (`lg`). Defaults to `md`. */
  gap?: BlockGridGap;
  /** The element to render instead of `<div>`, such as `"ul"`, whose cells are then `<li>`s. */
  as?: string;
}

/**
 * Slots: `media` (the image, video, illustration or component beside the
 * text), `actions` (buttons or links in a row under the description, such as
 * "Get started") and the default (content under the heading and actions, such
 * as a checklist, an Accordion or a form).
 */
export interface SplitSectionProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise. It
   * also names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /**
   * Where the media sits: after the text (`end`) or before it (`start`) once
   * the section is 45rem wide, or above it at every width (`top`). Below 45rem
   * `start` and `end` stack the text first. Defaults to `end`.
   */
  mediaPosition?: BlockMediaPosition;
  /**
   * How the text and the media line up side by side: on their centres
   * (`center`) or their top edges (`start`). Defaults to `center`.
   */
  align?: BlockAlign;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/**
 * Slots: `badge` (a short label above the title, usually a `TagGroup` or a
 * `Tag`), `actions` (buttons or links in a row under the description),
 * `media` (an image, video or component: under the text, or beside it for
 * `align="start"`) and the default (content under the actions, such as a line
 * of proof: logos, avatars or a rating).
 */
export interface HeroProps extends BlockSectionProps {
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** A sentence or two under the title. */
  description?: string;
  /**
   * `center` centres the text and puts the media under it at every width.
   * `start` aligns the text to the start edge and puts the media beside it once
   * the section is 45rem wide. Defaults to `center`.
   */
  align?: BlockAlign;
  /** The title's heading level. Defaults to 1: a page has one hero. */
  headingLevel?: BlockHeadingLevel;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** One feature in a FeatureGrid. */
export interface FeatureItem extends Omit<BlockFeatureItemData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon above the title: a registered icon's name, or a component. */
  icon?: IconName | IconComponent;
  /**
   * An image or component above the text, edge to edge in `cards` and `bento`,
   * drawn by the block's `#item-media` slot, which is given the item. Only an
   * item with `media` gets the slot, so put whatever the slot reads here, such
   * as an image's URL.
   */
  media?: unknown;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
}

/**
 * Slots: `actions` (buttons or links beside the heading), `footer` (content
 * under the grid, usually a SectionFooter with a link to more) and
 * `item-media`, scoped with `{ item, index }`, for each item that has `media`.
 */
export interface FeatureGridProps extends BlockSectionProps, BlockHeadingProps {
  /** The features, in reading order. */
  items: FeatureItem[];
  /** The columns at the grid's widest; it steps down as the section narrows. Defaults to 3. */
  columns?: 2 | 3 | 4;
  /**
   * `plain` sets each feature on the section, `cards` puts each in a Card,
   * and `bento` puts them in Cards that can span columns and rows. Defaults to
   * `plain`.
   */
  variant?: BlockFeatureVariant;
  /** Whether the heading and the features centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A router link for item actions that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** One number in a Metrics block, drawn as a Stat. */
export type MetricItem = BlockMetricItemData;

/**
 * Slots: `actions` (buttons or links beside the heading) and `footer`
 * (content under the numbers, such as a SectionFooter with a source or a
 * link).
 */
export interface MetricsProps extends BlockSectionProps, BlockHeadingProps {
  /** The numbers, in reading order. */
  items: MetricItem[];
  /**
   * The columns at the section's widest: two side by side from sm, all of them
   * from md. Defaults to one per item, from two to four.
   */
  columns?: 2 | 3 | 4;
  /** `plain` sets each number on the section, `cards` puts each in a Card. Defaults to `plain`. */
  variant?: BlockMetricsVariant;
  /** Whether the heading and the numbers centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/**
 * Slots: `actions` (the buttons or links that do what is asked, such as
 * "Start for free": usually one primary, and at most one more beside it),
 * `form` (a form in place of the actions, or above them: usually an email
 * field and a button; the block sets its width, up to 24rem) and `media` (an
 * image, video or component under the heading and the actions).
 */
export interface CallToActionProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * What the reader is asked to do, as a heading at `headingLevel`. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /**
   * `center` stacks the heading over the actions on the column's axis. `start`
   * aligns them to the start edge and, once the section is 45rem wide, puts the
   * actions and the form beside the heading. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `plain` sets the content on the section; `card` puts it in a tinted,
   * rounded panel on it. Defaults to `plain`.
   */
  variant?: BlockCallToActionVariant;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/**
 * Slot: the default, the rich text: headings, paragraphs, lists, quotes, code,
 * rules, tables and figures. Other attributes, `class` included, fall through
 * to the root element.
 */
export interface ProseProps {
  /**
   * The text size: body-medium (`md`, the default) for text beside other
   * content, or body-large (`lg`) for an article the page is about. Its
   * headings sit a step or two above.
   */
  size?: BlockProseSize;
  /** The element to render instead of `<div>`, such as `"article"`. */
  as?: string;
}

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn extends BlockFooterColumnData {
  /** The column's links, in reading order. */
  links: BlockLink[];
}

/**
 * Slots: `brand` (the logo, the site's name, or both), `newsletter` (a
 * sign-up form under the tagline, such as a Field, an Input and a Button; not
 * shown by `inline`) and `social` (links to the site elsewhere, such as icon
 * buttons, at the end of the legal row).
 */
export interface FooterProps extends BlockSectionProps {
  /**
   * How the links are laid out: `columns` of links under headings beside the
   * brand, one row of `links` above the legal row (`simple`), or the brand,
   * `links` and legal row all on one row that wraps (`inline`). Defaults to
   * `columns` when you pass `columns`, and `simple` otherwise.
   */
  variant?: BlockFooterVariant;
  /** A sentence under the brand on what the site is. Not shown by `inline`. */
  tagline?: string;
  /** The `columns` variant's links, each column under a heading. */
  columns?: FooterColumn[];
  /** The `simple` and `inline` variants' links, in one row. */
  links?: BlockLink[];
  /** The copyright line, at the start of the legal row. */
  legal?: string;
  /** Links beside the copyright line, such as "Privacy" and "Terms". */
  legalLinks?: BlockLink[];
  /** The nav's accessible name. Defaults to "Footer". */
  navLabel?: string;
  /** The level of each column's heading. Defaults to 2. */
  headingLevel?: BlockHeadingLevel;
  /** A router link for links that have a `to`, such as `RouterLink`. */
  linkAs?: BlockLinkAs;
  /** The element to render instead of `<footer>`. */
  as?: string;
}
