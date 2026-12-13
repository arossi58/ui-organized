import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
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
