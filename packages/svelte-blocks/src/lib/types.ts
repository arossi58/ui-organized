import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { ButtonPropsFn, IconComponent, IconName } from "@ui-organized/svelte";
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

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router or call analytics: give it an `href` (SvelteKit routes
 * a plain anchor), or render every link of a block your own way with the
 * block's `link` snippet, and wire tracking through `onClick`.
 */
export interface BlockLink extends BlockLinkData {
  /**
   * Runs on click. With the block's `link` snippet it arrives in `props()` as
   * `onclick`, so an element with a click handler of its own calls it from
   * that handler.
   */
  onClick?: (event: MouseEvent) => void;
}

/**
 * A block-level override for its links, such as a router's own link component
 * or a `<button>`: render `link` as your element, spreading `props()` on it.
 * The props are the library Button's, as its `asChild` hands them over (its
 * classes, `aria-current`, `data-block-link` and the link's `onClick`), with no
 * `href`: the element brings its own, from `link.href` or wherever it routes.
 *
 * ```svelte
 * {#snippet link(item, props)}
 *   <a href={resolve(item.href)} {...props()}>{item.label}</a>
 * {/snippet}
 * ```
 */
export type BlockLinkSnippet = Snippet<[BlockLink, ButtonPropsFn]>;

/** The heading props blocks share. */
export interface BlockHeadingProps {
  /** A word or two above the title naming the section's topic, such as "Pricing". */
  eyebrow?: string;
  /** The section's title. */
  title?: string;
  /** A sentence or two under the title. */
  description?: string;
  /** Buttons or links beside or under the heading. */
  actions?: Snippet;
  /** The title's heading level. */
  headingLevel?: HeadingLevel;
}

/** The props every block's root section takes. */
export interface BlockSectionProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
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
  class?: string;
}

export interface SectionProps extends BlockSectionProps {
  /** The element to render instead of `<section>`, such as `"footer"` or `"aside"`. */
  as?: string;
  children?: Snippet;
}

export interface ContainerProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
  /** The element to render instead of `<div>`. */
  as?: string;
  class?: string;
  children?: Snippet;
}

export interface GridProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * Columns at the widest. Narrower containers get fewer: 3 is two from 30rem
   * and three from 45rem; 4 is two from 30rem and four from 60rem; 2 is two
   * from 45rem. Defaults to 3.
   */
  columns?: BlockGridColumns;
  /** The space between cells: 24px (`md`) or 32px (`lg`). Defaults to `md`. */
  gap?: BlockGridGap;
  /** The element to render instead of `<div>`, such as `"ul"`. */
  as?: string;
  class?: string;
  children?: Snippet;
}

export interface SplitSectionProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise. It
   * also names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** The image, video, illustration or component beside the text. */
  media: Snippet;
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
  /** Buttons or links in a row under the description, such as "Get started". */
  actions?: Snippet;
  /** Content under the heading and actions, such as a checklist, an Accordion or a form. */
  children?: Snippet;
  /** The element to render instead of `<section>`, such as `"article"`. */
  as?: string;
}

export interface HeroProps extends BlockSectionProps {
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /** A sentence or two under the title. */
  description?: string;
  /**
   * A short label above the title, usually a `TagGroup` ("New", and a line on
   * what's new) or a `Tag`.
   */
  badge?: Snippet;
  /** Buttons or links in a row under the description, such as "Get started". */
  actions?: Snippet;
  /** An image, video or component: under the text, or beside it for `align="start"`. */
  media?: Snippet;
  /**
   * `center` centres the text and puts the media under it at every width.
   * `start` aligns the text to the start edge and puts the media beside it once
   * the section is 45rem wide. Defaults to `center`.
   */
  align?: BlockAlign;
  /** The title's heading level. Defaults to 1: a page has one hero. */
  headingLevel?: HeadingLevel;
  /** Content under the actions, such as a line of proof: logos, avatars or a rating. */
  children?: Snippet;
  /** The element to render instead of `<section>`, such as `"header"`. */
  as?: string;
}

/** One feature in a FeatureGrid. */
export interface FeatureItem extends Omit<BlockFeatureItemData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon above the title: its native name, or a component. */
  icon?: IconName | IconComponent;
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
  /**
   * Marks the item as having media, an image or component above the text (edge
   * to edge in `cards` and `bento`), and is what the block's `itemMedia`
   * snippet draws it from: an image's URL, a chart's data, or `true`. The
   * block calls `itemMedia` only for items whose `media` is set, and renders
   * no media wrapper for the rest.
   */
  media?: unknown;
}

export interface FeatureGridProps<Item extends FeatureItem = FeatureItem>
  extends BlockSectionProps, BlockHeadingProps {
  /** The features, in reading order. */
  items: Item[];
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
  /** Content under the grid, usually a SectionFooter with a link to more. */
  footer?: Snippet;
  /**
   * An item's media, drawn from its `media` field: called with the item and
   * its index, only for items whose `media` is set.
   */
  itemMedia?: Snippet<[Item, number]>;
  /** Renders every item's action your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

/** One number in a Metrics block, drawn as a Stat. */
export type MetricItem = BlockMetricItemData;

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
  /** Content under the numbers, such as a SectionFooter with a source or a link. */
  footer?: Snippet;
  /** The element to render instead of `<section>`. */
  as?: string;
}

export interface CallToActionProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * What the reader is asked to do, as a heading at `headingLevel`. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: string;
  /**
   * The buttons or links that do it, such as "Start for free": usually one
   * primary, and at most one more beside it.
   */
  actions?: Snippet;
  /**
   * A form in place of the actions, or above them: usually an email field and
   * a button. The block sets its width, up to 24rem; what goes inside is yours.
   */
  form?: Snippet;
  /** An image, video or component under the heading and the actions. */
  media?: Snippet;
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

export interface ProseProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /**
   * The text size: body-medium (`md`, the default) for text beside other
   * content, or body-large (`lg`) for an article the page is about. Its
   * headings sit a step or two above.
   */
  size?: BlockProseSize;
  /** The element to render instead of `<div>`, such as `"article"`. */
  as?: string;
  class?: string;
  /** The article: its elements, or a CMS's sanitised HTML through `{@html}`. */
  children?: Snippet;
}

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn extends Omit<BlockFooterColumnData, "links"> {
  /** The column's links, in reading order. */
  links: BlockLink[];
}

export interface FooterProps extends BlockSectionProps {
  /**
   * How the links are laid out: `columns` of links under headings beside the
   * brand, one row of `links` above the legal row (`simple`), or the brand,
   * `links` and legal row all on one row that wraps (`inline`). Defaults to
   * `columns` when you pass `columns`, and `simple` otherwise.
   */
  variant?: BlockFooterVariant;
  /** The logo, the site's name, or both. */
  brand?: Snippet;
  /** A sentence under the brand on what the site is. Not shown by `inline`. */
  tagline?: string;
  /**
   * A sign-up form under the tagline, such as a Field, an Input and a Button.
   * Not shown by `inline`.
   */
  newsletter?: Snippet;
  /** The `columns` variant's links, each column under a heading. */
  columns?: FooterColumn[];
  /** The `simple` and `inline` variants' links, in one row. */
  links?: BlockLink[];
  /** Links to the site elsewhere, such as icon buttons, at the end of the legal row. */
  social?: Snippet;
  /** The copyright line, at the start of the legal row. */
  legal?: string;
  /** Links beside the copyright line, such as "Privacy" and "Terms". */
  legalLinks?: BlockLink[];
  /** The nav's accessible name. Defaults to "Footer". */
  navLabel?: string;
  /** The level of each column's heading. Defaults to 2. */
  headingLevel?: HeadingLevel;
  /** Renders every link your own way, such as a router link. See `BlockLinkSnippet`. */
  link?: BlockLinkSnippet;
  /** The element to render instead of `<footer>`. */
  as?: string;
}
