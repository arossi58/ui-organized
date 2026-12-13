import type {
  BlockGridColumns,
  BlockGridGap,
  BlockPadding,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

export type {
  BlockAlign,
  BlockGridColumns,
  BlockGridGap,
  BlockPadding,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";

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
