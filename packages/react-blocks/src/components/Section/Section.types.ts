import type { ReactElement, ReactNode } from "react";
import type { BlockSectionProps } from "../../types.js";

export interface SectionProps extends BlockSectionProps {
  /**
   * The element to render instead of `<section>`, such as `<footer />` or
   * `<aside />`. Its own children are replaced by the section's.
   */
  render?: ReactElement;
  children?: ReactNode;
}
