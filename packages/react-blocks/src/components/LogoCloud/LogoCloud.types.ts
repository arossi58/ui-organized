import type { ReactElement, ReactNode } from "react";
import type { BlockLogoCloudColumns, BlockLogoCloudVariant } from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One logo in a LogoCloud. */
export interface LogoCloudItem extends Pick<BlockLink, "id" | "href" | "render" | "onClick"> {
  /** Whose logo it is. A screen reader hears this in place of the picture. */
  name: string;
  /**
   * The logo: an `<img>` with an empty `alt`, an inline SVG, or a styled
   * wordmark. The block sets images and SVGs to one height; `name` names it.
   */
  logo: ReactNode;
}

export interface LogoCloudProps extends BlockSectionProps, Pick<BlockHeadingProps, "headingLevel"> {
  /**
   * A line saying who the logos are, such as "Trusted by 4,000 teams", as a
   * heading at `headingLevel`. It also names the section, unless `aria-label`
   * or `aria-labelledby` does.
   */
  title?: ReactNode;
  /** The logos, in the order to show them. */
  logos: LogoCloudItem[];
  /**
   * `grid` sets the logos in equal cells that wrap; `marquee` scrolls them in
   * one row, and pauses while hovered or focused. In a marquee the logos are
   * never links: a moving target is hard to hit, and the copies the marquee
   * draws to fill the row cannot hold focus. Defaults to `grid`.
   */
  variant?: BlockLogoCloudVariant;
  /**
   * `center` centres the title over the logos. `start` starts it at the edge
   * and, once the section is 45rem wide, puts it beside them. Defaults to
   * `center`.
   */
  align?: BlockAlign;
  /**
   * The grid's columns at its widest: two across at first, three from sm, and
   * these from md. Defaults to one per logo up to six; past six, whichever of
   * six, five or four leaves the fullest last row.
   */
  columns?: BlockLogoCloudColumns;
  /** A marquee's speed, in pixels a second. Defaults to Marquee's own. */
  speed?: number;
  /** Renders a logo's link when the logo has no `render` of its own, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
