import type { HTMLAttributes, ReactElement } from "react";
import type { BlockProseSize } from "@ui-organized/blocks-core";

export interface ProseProps extends HTMLAttributes<HTMLElement> {
  /**
   * The text size: body-medium (`md`, the default) for text beside other
   * content, or body-large (`lg`) for an article the page is about. Its
   * headings sit a step or two above.
   */
  size?: BlockProseSize;
  /**
   * The element to render instead of `<div>`, such as `<article />`. Its own
   * children are replaced.
   */
  render?: ReactElement;
}
