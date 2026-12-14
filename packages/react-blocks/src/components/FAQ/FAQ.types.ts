import type { ReactElement, ReactNode } from "react";
import type { AccordionProps } from "@ui-organized/react";
import type { BlockFaqLayout } from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** One question in an FAQ, and the answer it opens on. */
export interface FAQItem {
  /** A stable key, also what `open`, `defaultOpen` and `onOpenChange` name it by. */
  id: string;
  /** The question, as the reader would ask it. A heading one level below the title holds its button. */
  question: ReactNode;
  /** The answer: a sentence or two, or a short list and a link. */
  answer: ReactNode;
  /** Whether the question can't be opened. */
  disabled?: boolean;
}

export interface FAQProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * The section's heading. It also names the section, unless `aria-label` or
   * `aria-labelledby` does. Each question is a heading one level below it, so
   * `headingLevel` sets both: an FAQ under a page's h2 takes 3, and its
   * questions are h4.
   */
  title: ReactNode;
  /** The questions, in the order a reader would ask them. */
  items: FAQItem[];
  /**
   * `stacked` centres the heading over the questions. `split` puts the heading
   * beside them, at the start, once the section is 45rem wide. Defaults to
   * `stacked`.
   */
  layout?: BlockFaqLayout;
  /** Whether several answers can be open at once. Defaults to true. */
  multiple?: boolean;
  /** The ids of the open questions, controlled. */
  open?: string[];
  /** The ids of the questions open at first. */
  defaultOpen?: string[];
  /** Runs with the ids of the open questions whenever one opens or closes. */
  onOpenChange?: (open: string[]) => void;
  /** The Accordion's look: rules between questions, a bordered box, or a card each. Defaults to `default`. */
  accordionVariant?: AccordionProps["variant"];
  /** Content under the questions, such as where to ask one that isn't here. */
  footer?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
