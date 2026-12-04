import { forwardRef } from "react";
import { blockProseStyles, cx } from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { ProseProps } from "./Prose.types.js";

/**
 * Type for rich text, such as an article's body from Markdown or a CMS: its
 * headings, paragraphs, lists, quotes, code, rules, tables and figures.
 *
 * Not a section: put it in one, or in a Container or a card. It fills its
 * column, so a narrow column (a Section of width `sm`) keeps the lines short
 * enough to read. It styles only those elements as its direct children, so a
 * component placed among them keeps its own look, and only links, code and
 * images with no class of their own, as Markdown writes them.
 *
 * Pass the HTML as children, or a CMS's string as `dangerouslySetInnerHTML`
 * once it has been sanitised.
 */
export const Prose = forwardRef<HTMLElement, ProseProps>(function Prose(
  { size = "md", render, className, children, ...props },
  ref,
) {
  return renderHost(
    "div",
    render,
    { ...props, className: cx(blockProseStyles({ size }), className), ref: ref as never },
    children,
  );
});
