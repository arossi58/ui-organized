import type { ReactElement, ReactNode } from "react";
import type { BlockCallToActionVariant } from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

export interface CallToActionProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * What the reader is asked to do, as a heading at `headingLevel`. It also
   * names the section, unless `aria-label` or `aria-labelledby` does.
   */
  title: ReactNode;
  /**
   * The buttons or links that do it, such as "Start for free": usually one
   * primary, and at most one more beside it.
   */
  actions?: ReactNode;
  /**
   * A form in place of the actions, or above them: usually an email field and
   * a button. The block sets its width, up to 24rem; what goes inside is yours.
   */
  form?: ReactNode;
  /** An image, video or component under the heading and the actions. */
  media?: ReactNode;
  /**
   * `center` stacks the heading over the actions on the column's axis. `start`
   * aligns them to the start edge and, once the section is 45rem wide, puts the
   * actions and the form beside the heading. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * `plain` sets the content on the section; `card` puts it in a tinted,
   * rounded panel on it. Defaults to `plain`.
   */
  variant?: BlockCallToActionVariant;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
