import type { ReactElement, ReactNode } from "react";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockMediaPosition,
  BlockSectionProps,
} from "../../types.js";

export interface SplitSectionProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise. It
   * also names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: ReactNode;
  /** The image, video, illustration or component beside the text. */
  media: ReactNode;
  /**
   * Where the media sits: after the text (`end`) or before it (`start`) once
   * the section is 45rem wide, or above it at every width (`top`). Below 45rem
   * `start` and `end` stack the text first. Defaults to `end`.
   */
  mediaPosition?: BlockMediaPosition;
  /**
   * How the text and the media line up side by side: on their centres
   * (`center`) or their top edges (`start`). Defaults to `center`.
   */
  align?: BlockAlign;
  /** Buttons or links in a row under the description, such as "Get started". */
  actions?: ReactNode;
  /** Content under the heading and actions, such as a checklist, an Accordion or a form. */
  children?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
