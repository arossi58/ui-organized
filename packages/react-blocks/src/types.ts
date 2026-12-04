import type { HTMLAttributes, MouseEventHandler, ReactElement, ReactNode } from "react";
import type { BlockPadding, BlockTone, BlockWidth } from "@ui-organized/blocks-core";

export type {
  BlockAlign,
  BlockCallToActionVariant,
  BlockFaqLayout,
  BlockFeatureSpan,
  BlockFeatureVariant,
  BlockFooterVariant,
  BlockHeaderNavCollapse,
  BlockLogoCloudColumns,
  BlockLogoCloudVariant,
  BlockTestimonialsColumns,
  BlockTestimonialsVariant,
  BlockGridColumns,
  BlockGridGap,
  BlockMediaPosition,
  BlockMetricsVariant,
  BlockPadding,
  BlockProseSize,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

/**
 * A link a block renders, such as a nav item, a footer link or a call to
 * action. Blocks never import a router or call analytics: pass `render` (a
 * router `<Link>`, or a `<button>`) and wire tracking through `onClick`.
 */
export interface BlockLink {
  /** A stable key. Defaults to the label when that is a string. */
  id?: string;
  /** The visible text. */
  label: ReactNode;
  /** A plain `<a href>`. Ignored when `render` is set; give the element its own. */
  href?: string;
  /** The element to render instead, such as `<Link to="/pricing" />` or `<button />`. */
  render?: ReactElement;
  /** Marks the link as the current page with `aria-current="page"`. */
  current?: boolean;
  /** Runs on click, alongside any `onClick` the `render` element has. */
  onClick?: MouseEventHandler<HTMLElement>;
}

/**
 * A block-level fallback for links without a `render`: return the element to
 * render for `link`, or `undefined` for a plain `<a href>`.
 */
export type RenderLink = (link: BlockLink) => ReactElement | undefined;

/** The props every block's root section takes. */
export interface BlockSectionProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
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

/** The heading props blocks share. */
export interface BlockHeadingProps {
  /** A word or two above the title naming the section's topic, such as "Pricing". */
  eyebrow?: ReactNode;
  /** The section's title. */
  title?: ReactNode;
  /** A sentence or two under the title. */
  description?: ReactNode;
  /** Buttons or links beside or under the heading. */
  actions?: ReactNode;
  /** The title's heading level. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}
