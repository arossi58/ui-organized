import type { ReactElement, ReactNode } from "react";
import type {
  BlockAwardItemData,
  BlockAwardsColumns,
  BlockAwardsVariant,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One award. */
export interface AwardItem
  extends
    Omit<BlockAwardItemData, "title" | "issuer" | "year">,
    Pick<BlockLink, "render" | "onClick"> {
  /** A stable key. Defaults to the title when that is a string. */
  id?: string;
  /** The award, such as "Best developer tool". With a link, it is the link's name. */
  title: ReactNode;
  /** Who gave it. */
  issuer?: ReactNode;
  /** When, as the reader should see it, such as "2025". */
  year?: ReactNode;
  /**
   * The award's badge or the issuer's logo: an `<img>` or an inline SVG, which
   * the block sets to one height at its own width. It is decoration, hidden
   * from a screen reader, because the title and issuer already say what it
   * shows.
   */
  logo?: ReactNode;
  /**
   * Where to read about it. Makes the whole award one link, named by its
   * title. Ignored when `render` is set; give the element its own.
   */
  href?: string;
}

export interface AwardsProps extends BlockSectionProps, BlockHeadingProps {
  /** The awards, in the order to show them. */
  items: AwardItem[];
  /**
   * `grid` sets each award's badge over its title, issuer and year, in
   * cells. `list` gives each a row, with the year at the end. Defaults to
   * `grid`.
   */
  variant?: BlockAwardsVariant;
  /**
   * Whether the heading, and a grid's rows, centre or start at the edge. A
   * grid's awards are always centred in their cells. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `grid` only: the columns at its widest, two across at first, three from
   * sm and these from md. Defaults to one per award up to six; past six,
   * whichever of six, five or four leaves the fullest last row, as a
   * LogoCloud's.
   */
  columns?: BlockAwardsColumns;
  /** Renders an award's link when it has no `render` of its own, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
