import type { ReactElement, ReactNode } from "react";
import type {
  BlockReviewItemData,
  BlockReviewsLayout,
  BlockReviewSummaryData,
} from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** The ratings behind the summary: the average, how many, and how they are spread. */
export type ReviewSummary = BlockReviewSummaryData;

/** One review. */
export interface Review extends Omit<BlockReviewItemData, "title" | "body"> {
  /** A headline over the review, set as a heading one level below the section's. */
  title?: ReactNode;
  /** The review itself. A string is set as one paragraph; pass elements for more. */
  body: ReactNode;
}

export interface ReviewsProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The average, the number of ratings and how the scores are spread. The
   * block does no averaging of its own: without a summary it shows the list
   * alone.
   */
  summary?: ReviewSummary;
  /** The reviews, in reading order. */
  reviews: Review[];
  /**
   * `stacked` puts the summary above the list, in a reading column. `split`
   * sets it beside the list from the md breakpoint, where it stays in view as
   * the list scrolls. Defaults to `stacked`.
   */
  layout?: BlockReviewsLayout;
  /** The scale the ratings are out of. Defaults to 5. */
  max?: number;
  /**
   * The line under the average, such as "Based on 128 reviews". The caller
   * writes it, plural and all.
   */
  summaryLabel?: string;
  /**
   * Each rating in words, for a screen reader, with `{rating}` and `{max}`
   * replaced. The stars themselves are hidden from it. Defaults to
   * "{rating} out of {max} stars".
   */
  ratingLabel?: string;
  /**
   * A distribution row's label, with `{stars}` replaced: shown before the bar,
   * and the bar's accessible name. Defaults to "{stars} stars".
   */
  distributionLabel?: string;
  /** In the summary, under the distribution, such as a "Write a review" button. */
  action?: ReactNode;
  /** Under the list, such as pagination or a "Show more" button. */
  footer?: ReactNode;
  /** Shown in place of the list when there are no reviews. */
  noReviews?: ReactNode;
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
