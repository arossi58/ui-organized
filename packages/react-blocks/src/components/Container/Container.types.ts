import type { HTMLAttributes, ReactElement } from "react";
import type { BlockWidth } from "../../types.js";

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  /**
   * The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to
   * `lg`. A page can redefine a width with `--block-width-sm`, `-md` or `-lg`,
   * and the gutter beside it with `--block-gutter` (`BLOCK_HOOKS`).
   */
  width?: BlockWidth;
  /** The element to render instead of `<div>`. Its own children are replaced. */
  render?: ReactElement;
}
