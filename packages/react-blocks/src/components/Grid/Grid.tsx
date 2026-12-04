import { forwardRef } from "react";
import { blockGridStyles, cx } from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { GridProps } from "./Grid.types.js";

/**
 * Equal columns that step up with the Section or Container around it. Outside
 * one there is no width to respond to, so it stays a single column.
 */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(
  { columns = 3, gap = "md", render, className, children, ...props },
  ref,
) {
  return renderHost(
    "div",
    render,
    { ...props, className: cx(blockGridStyles({ columns, gap }), className), ref: ref as never },
    children,
  );
});
