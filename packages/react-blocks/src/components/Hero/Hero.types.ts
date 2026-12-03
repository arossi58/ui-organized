import type { ReactElement, ReactNode } from "react";
import type { BlockAlign, BlockSectionProps } from "../../types.js";

export interface HeroProps extends BlockSectionProps {
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: ReactNode;
  /** A sentence or two under the title. */
  description?: ReactNode;
  /**
   * A short label above the title, usually a `TagGroup` ("New", and a line on
   * what's new) or a `Tag`.
   */
  badge?: ReactNode;
  /** Buttons or links in a row under the description, such as "Get started". */
  actions?: ReactNode;
  /** An image, video or component: under the text, or beside it for `align="start"`. */
  media?: ReactNode;
  /**
   * `center` centres the text and puts the media under it at every width.
   * `start` aligns the text to the start edge and puts the media beside it once
   * the section is 45rem wide. Defaults to `center`.
   */
  align?: BlockAlign;
  /** The title's heading level. Defaults to 1: a page has one hero. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Content under the actions, such as a line of proof: logos, avatars or a rating. */
  children?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
