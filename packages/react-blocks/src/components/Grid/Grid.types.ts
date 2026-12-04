import type { HTMLAttributes, ReactElement } from "react";
import type { BlockGridColumns, BlockGridGap } from "../../types.js";

export interface GridProps extends HTMLAttributes<HTMLElement> {
  /**
   * Columns at the widest. Narrower containers get fewer: 3 is two from 30rem
   * and three from 45rem; 4 is two from 30rem and four from 60rem; 2 is two
   * from 45rem. Defaults to 3.
   */
  columns?: BlockGridColumns;
  /** The space between cells: 24px (`md`) or 32px (`lg`). Defaults to `md`. */
  gap?: BlockGridGap;
  /** The element to render instead of `<div>`, such as `<ul />`. Its own children are replaced. */
  render?: ReactElement;
}
