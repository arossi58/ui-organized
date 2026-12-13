/*
 * The data the blocks' lists are made of, and the contexts their templates
 * get. The shapes are blocks-core's, with every text field a `string`; each one
 * here adds only what Angular passes another way (BLOCKS.md, "Ports"): a
 * link's `onClick`, and a feature's `media` for its template.
 */
import type {
  BlockFeatureItemData,
  BlockFooterColumnData,
  BlockLinkData,
  BlockMetricItemData,
} from "@ui-organized/blocks-core";

export type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFaqLayout,
  BlockFeatureItemData,
  BlockFeatureSpan,
  BlockFeatureVariant,
  BlockFooterColumnData,
  BlockFooterVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockHeaderNavCollapse,
  BlockLinkData,
  BlockLogoCloudColumns,
  BlockLogoCloudVariant,
  BlockMediaPosition,
  BlockMetricItemData,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

/** A title's heading level. */
export type BlockHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A link a block renders, such as a footer link or a feature's action. Blocks
 * never import a router: give the block an `ng-template[uioBlockLink]` to
 * render its links as router links (`UioBlockLink`), and wire tracking through
 * `onClick`.
 */
export interface BlockLink extends BlockLinkData {
  /**
   * Runs on click, before any handler the link's element has of its own (a
   * `routerLink`'s navigation, or the caller's `(click)`).
   */
  onClick?: (event: MouseEvent) => void;
}

/** One feature in a FeatureGrid. */
export interface FeatureItem extends Omit<BlockFeatureItemData, "action"> {
  /** A link at the foot of the item, such as "Read the guide". */
  action?: BlockLink;
  /**
   * What the item's media shows, for the grid's
   * `ng-template[uioFeatureGridItemMedia]` to draw above the text: an image's
   * address, a chart's data, or anything else the template reads. Edge to edge
   * in `cards` and `bento`. An item without it gets no media, and neither does
   * any item while the grid has no template.
   */
  media?: unknown;
}

/** One number in a Metrics block, drawn as a Stat. */
export type MetricItem = BlockMetricItemData;

/** A column of links under a heading, such as "Product" or "Company". */
export interface FooterColumn extends Omit<BlockFooterColumnData, "links"> {
  /** The column's links, in reading order. */
  links: BlockLink[];
}

/** What an `ng-template[uioBlockLink]` gets: the link, as `let-link`. */
export interface BlockLinkContext {
  $implicit: BlockLink;
}

/**
 * What an `ng-template[uioFeatureGridItemMedia]` gets: the item, as
 * `let-item`, and its place in the list, as `let-index="index"`.
 */
export interface FeatureGridItemContext {
  $implicit: FeatureItem;
  index: number;
}
