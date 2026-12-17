import { describe, expect, it } from "vitest";
import {
  blockReviewsStyles,
  formatReviewAverage,
  reviewDistribution,
  reviewDistributionLabel,
  reviewKey,
  reviewRatingLabel,
  reviewStars,
} from "./reviews.js";

describe("Reviews", () => {
  it("defaults to a stacked block with a centred heading", () => {
    expect(blockReviewsStyles()).toBe(
      "block-reviews block-reviews--stacked block-reviews--align-center",
    );
    expect(blockReviewsStyles({ layout: "split", align: "start" })).toBe(
      "block-reviews block-reviews--split block-reviews--align-start",
    );
  });

  it("spreads a distribution over rows from the highest score down", () => {
    const rows = reviewDistribution({ distribution: [60, 25, 10, 3, 2] });
    expect(rows.map((row) => row.stars)).toEqual([5, 4, 3, 2, 1]);
    expect(rows.map((row) => row.count)).toEqual([60, 25, 10, 3, 2]);
    expect(rows.map((row) => row.share)).toEqual([0.6, 0.25, 0.1, 0.03, 0.02]);
    expect(rows.map((row) => row.percent)).toEqual([60, 25, 10, 3, 2]);
  });

  it("shares by the distribution's own sum, and rounds the percentage", () => {
    const rows = reviewDistribution({ distribution: [2, 1] }, 2);
    expect(rows[0]!.share).toBeCloseTo(2 / 3);
    expect(rows.map((row) => row.percent)).toEqual([67, 33]);
  });

  it("gives zeros for an absent or short distribution, and drops what is past max", () => {
    const none = { stars: 0, count: 0, share: 0, percent: 0 };
    expect(reviewDistribution(undefined)).toEqual(
      [5, 4, 3, 2, 1].map((stars) => ({ ...none, stars })),
    );
    expect(reviewDistribution({})).toHaveLength(5);
    expect(reviewDistribution({ distribution: [] }).every((row) => row.share === 0)).toBe(true);
    expect(reviewDistribution({ distribution: [3, 1] }).map((row) => row.count)).toEqual([
      3, 1, 0, 0, 0,
    ]);
    expect(reviewDistribution({ distribution: [1, 1, 1, 1] }, 3).map((row) => row.stars)).toEqual([
      3, 2, 1,
    ]);
    expect(reviewDistribution({ distribution: [1, 1, 1, 9] }, 3)[0]!.share).toBeCloseTo(1 / 3);
  });

  it("counts none for a count that isn't a positive number, and has no rows on no scale", () => {
    expect(
      reviewDistribution({ distribution: [-4, Number.NaN, 2, Infinity, 0] }).map((r) => r.count),
    ).toEqual([0, 0, 2, 0, 0]);
    expect(reviewDistribution({ distribution: [1] }, 0)).toEqual([]);
    expect(reviewDistribution({ distribution: [1] }, Number.NaN)).toEqual([]);
    expect(reviewDistribution({ distribution: [1, 1] }, 2.9)).toHaveLength(2);
  });

  it("formats an average to one decimal", () => {
    expect(formatReviewAverage(4.6)).toBe("4.6");
    expect(formatReviewAverage(4)).toBe("4.0");
    expect(formatReviewAverage(4.649)).toBe("4.6");
    expect(formatReviewAverage(3.96)).toBe("4.0");
    expect(formatReviewAverage(Number.NaN)).toBe("0.0");
  });

  it("fills stars to the nearest half, between none and max", () => {
    expect(reviewStars(4.6)).toBe(4.5);
    expect(reviewStars(4.8)).toBe(5);
    expect(reviewStars(4.2)).toBe(4);
    expect(reviewStars(3)).toBe(3);
    expect(reviewStars(9)).toBe(5);
    expect(reviewStars(-1)).toBe(0);
    expect(reviewStars(Number.NaN)).toBe(0);
    expect(reviewStars(8, 10)).toBe(8);
  });

  it("writes a rating and a row's score into their templates", () => {
    expect(reviewRatingLabel("{rating} out of {max} stars", 4, 5)).toBe("4 out of 5 stars");
    expect(reviewRatingLabel("{rating} out of {max} stars", "4.6", 5)).toBe("4.6 out of 5 stars");
    expect(reviewRatingLabel("{rating}/{max} ({rating})", 3, 10)).toBe("3/10 (3)");
    expect(reviewRatingLabel("Rated", 3, 5)).toBe("Rated");
    expect(reviewDistributionLabel("{stars}-star", 5)).toBe("5-star");
    expect(reviewDistributionLabel("{stars}", 1)).toBe("1");
  });

  it("keys a review by its id, or its author and date", () => {
    const author = { name: "Vinny Rossi" };
    expect(reviewKey({ id: "r1", author })).toBe("r1");
    expect(reviewKey({ author, date: "3 March 2026", dateTime: "2026-03-03" })).toBe(
      "Vinny Rossi|2026-03-03",
    );
    expect(reviewKey({ author, date: "3 March 2026" })).toBe("Vinny Rossi|3 March 2026");
    expect(reviewKey({ author })).toBe("Vinny Rossi|");
  });
});
