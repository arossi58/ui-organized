/**
 * Reviews: what customers scored something, as a summary (the average, its
 * stars and how the scores are spread) and the reviews themselves.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter,
 * so a summary's bars and a rating's words agree in all four frameworks. The
 * markup each adapter renders is written out at the top of
 * `styles/reviews.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockReviewItemData, BlockReviewsLayout, BlockReviewSummaryData } from "./forms.js";
import type { BlockAlign } from "./layout.js";

/**
 * A Reviews block's root, on top of the section classes: the summary above the
 * list or beside it, and whether the heading centres or starts at the edge.
 */
export const blockReviewsStyles = cva("block-reviews", {
  variants: {
    layout: {
      stacked: "block-reviews--stacked",
      split: "block-reviews--split",
    } satisfies Record<BlockReviewsLayout, string>,
    align: {
      center: "block-reviews--align-center",
      start: "block-reviews--align-start",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { layout: "stacked", align: "center" },
});

export type BlockReviewsVariants = VariantProps<typeof blockReviewsStyles>;

/** One row of a summary's distribution: a score, and how many ratings gave it. */
export interface BlockReviewDistributionRow {
  /** The score the row is for, from `max` down to 1. */
  stars: number;
  /** How many ratings gave it. */
  count: number;
  /** Its part of all the ratings in the distribution, from 0 to 1. */
  share: number;
  /** The share as a whole percentage, from 0 to 100: the value its bar shows. */
  percent: number;
}

const whole = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;

/** The scale as a whole number of stars, none at the least. */
const scale = (max: number): number => Math.max(Math.trunc(max) || 0, 0);

/**
 * A summary's distribution as rows, one per score from `max` down to 1. Each
 * row's share is its count over the sum of every row's, so the bars add up to
 * the whole whatever the summary's own `count` says. An absent distribution,
 * or a score a short one doesn't reach, counts none; an entry past `max` is
 * dropped, as is a count that isn't a positive number.
 */
export function reviewDistribution(
  summary: Pick<BlockReviewSummaryData, "distribution"> | undefined,
  max = 5,
): BlockReviewDistributionRow[] {
  const total = scale(max);
  const counts = Array.from({ length: total }, (_, i) => whole(summary?.distribution?.[i]));
  const sum = counts.reduce((a, b) => a + b, 0);
  return counts.map((count, i) => {
    const share = sum > 0 ? count / sum : 0;
    return { stars: total - i, count, share, percent: Math.round(share * 100) };
  });
}

/** An average as it is shown: one decimal, always, so 4 reads "4.0". */
export function formatReviewAverage(average: number): string {
  return (Number.isFinite(average) ? average : 0).toFixed(1);
}

/**
 * The stars a rating fills: rounded to the nearest half and held between none
 * and `max`, so 4.6 fills four and a half.
 */
export function reviewStars(rating: number, max = 5): number {
  const halves = Math.round((Number.isFinite(rating) ? rating : 0) * 2) / 2;
  return Math.min(Math.max(halves, 0), scale(max));
}

/**
 * A rating in words: every `{rating}` and `{max}` in `template` replaced. The
 * rating goes in as it is given, so an average can be passed already
 * formatted ("4.6").
 */
export function reviewRatingLabel(template: string, rating: number | string, max: number): string {
  return template.split("{rating}").join(String(rating)).split("{max}").join(String(max));
}

/** A distribution row's label: every `{stars}` in `template` replaced. */
export function reviewDistributionLabel(template: string, stars: number): string {
  return template.split("{stars}").join(String(stars));
}

/**
 * A review's key in the list: its `id`, or its author's name and its date (the
 * machine's when it has one), which tells two reviews by one person apart.
 */
export function reviewKey(
  review: Pick<BlockReviewItemData, "id" | "date" | "dateTime"> & { author: { name: string } },
): string {
  return review.id ?? `${review.author.name}|${review.dateTime ?? review.date ?? ""}`;
}
