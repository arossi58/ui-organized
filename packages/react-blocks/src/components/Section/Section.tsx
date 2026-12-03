import { forwardRef } from "react";
import {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockSectionStyles,
  blockToneAttributes,
  cx,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { SectionProps } from "./Section.types.js";

/**
 * A full-width band with a surface and a centred column. Every block is one,
 * and anything a block doesn't cover goes in one.
 *
 * Its inner column is a Container, so a Grid or any block-aware layout inside
 * it responds to the section's width, not the window's.
 */
export const Section = forwardRef<HTMLElement, SectionProps>(function Section(
  { tone = "default", padding = "md", width = "lg", render, className, children, ...props },
  ref,
) {
  return renderHost(
    "section",
    render,
    {
      ...props,
      ...blockToneAttributes(tone),
      className: cx(blockSectionStyles({ tone, padding }), className),
      ref: ref as never,
    },
    <div className={cx(blockContainerStyles({ width }), BLOCK_SECTION_INNER_CLASS)}>
      {children}
    </div>,
  );
});
