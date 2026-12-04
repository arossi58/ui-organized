import { forwardRef } from "react";
import { blockContainerStyles, cx } from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { ContainerProps } from "./Container.types.js";

/**
 * A centred column of at most `width`, with a gutter. Blocks inside it lay out
 * against its width. A Section already has one; use this for content outside a
 * section, or a narrower column inside one.
 *
 * The gutter is 20px, and 32px once the space it sits in is 45rem wide, the
 * same as a Section's, so a Container between sections lines up with them. A
 * Container inside another (or inside a Section) adds no gutter of its own.
 */
export const Container = forwardRef<HTMLElement, ContainerProps>(function Container(
  { width = "lg", render, className, children, ...props },
  ref,
) {
  return renderHost(
    "div",
    render,
    { ...props, className: cx(blockContainerStyles({ width }), className), ref: ref as never },
    children,
  );
});
