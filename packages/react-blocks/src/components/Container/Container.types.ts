import type { HTMLAttributes, ReactElement } from "react";
import type { BlockWidth } from "../../types.js";

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  /** The widest the content gets: 40, 60 or 72.5rem, or `full`. Defaults to `lg`. */
  width?: BlockWidth;
  /** The element to render instead of `<div>`. Its own children are replaced. */
  render?: ReactElement;
}
