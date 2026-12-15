/** The range math behind brush and zoom: which rows a range covers, and how a zoom moves it. */
import { describe, expect, it } from "vitest";
import {
  defaultSpan,
  fitSpan,
  panSpan,
  zoomRangeOf,
  zoomSpan,
  zoomSpanBy,
  ZOOM_MIN_ROWS,
} from "./range.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"].map((month, i) => ({
  month,
  n: i * 10,
  day: new Date(Date.UTC(2026, 0, 1 + i * 7)),
  v: i,
}));

describe("zoomSpan", () => {
  it("is every row for no range", () => {
    expect(zoomSpan(MONTHS, "month", null)).toEqual([0, 7]);
    expect(zoomSpan(MONTHS, "month", undefined)).toEqual([0, 7]);
  });

  it("finds categories by value, ends included", () => {
    expect(zoomSpan(MONTHS, "month", { from: "Mar", to: "Jun" })).toEqual([2, 5]);
    // Either order.
    expect(zoomSpan(MONTHS, "month", { from: "Jun", to: "Mar" })).toEqual([2, 5]);
  });

  it("takes an end no row holds as the first or last row", () => {
    expect(zoomSpan(MONTHS, "month", { from: "Dec", to: "Mar" })).toEqual([0, 2]);
    expect(zoomSpan(MONTHS, "month", { from: "Jun", to: "Dec" })).toEqual([5, 7]);
  });

  it("finds numbers and dates by place, between the ends", () => {
    expect(zoomSpan(MONTHS, "n", { from: 15, to: 52 })).toEqual([2, 5]);
    expect(zoomSpan(MONTHS, "n", { from: 20, to: 50 })).toEqual([2, 5]);
    const { day } = MONTHS[3]!;
    expect(zoomSpan(MONTHS, "day", { from: MONTHS[1]!.day, to: day })).toEqual([1, 3]);
    // A date equal in time but another object is the same date.
    expect(zoomSpan(MONTHS, "day", { from: new Date(+day), to: MONTHS[6]!.day })).toEqual([3, 6]);
  });

  it("covers at least two rows", () => {
    expect(ZOOM_MIN_ROWS).toBe(2);
    expect(zoomSpan(MONTHS, "month", { from: "Mar", to: "Mar" })).toEqual([2, 3]);
    expect(zoomSpan(MONTHS, "month", { from: "Aug", to: "Aug" })).toEqual([6, 7]);
    // A range between two rows takes the two around it.
    expect(zoomSpan(MONTHS, "n", { from: 21, to: 29 })).toEqual([2, 3]);
    // Past either end: the two rows at that end.
    expect(zoomSpan(MONTHS, "n", { from: 500, to: 900 })).toEqual([6, 7]);
    expect(zoomSpan(MONTHS, "n", { from: -90, to: -10 })).toEqual([0, 1]);
  });

  it("is every row when there are fewer than two", () => {
    expect(zoomSpan([], "month", { from: "Jan", to: "Feb" })).toEqual([0, 0]);
    expect(zoomSpan([MONTHS[0]!], "month", { from: "Jan", to: "Jan" })).toEqual([0, 0]);
  });
});

describe("zoomRangeOf", () => {
  it("writes a span in the rows' own values and types", () => {
    expect(zoomRangeOf(MONTHS, "month", [2, 5])).toEqual({ from: "Mar", to: "Jun" });
    expect(zoomRangeOf(MONTHS, "n", [2, 5])).toEqual({ from: 20, to: 50 });
    const range = zoomRangeOf(MONTHS, "day", [1, 3]);
    expect(range.from).toBeInstanceOf(Date);
    expect(range.from).toBe(MONTHS[1]!.day);
  });

  it("round-trips through zoomSpan", () => {
    for (const index of ["month", "n", "day"]) {
      expect(zoomSpan(MONTHS, index, zoomRangeOf(MONTHS, index, [3, 6]))).toEqual([3, 6]);
    }
  });
});

describe("fitSpan", () => {
  it("clamps, rounds, orders and widens to two rows", () => {
    expect(fitSpan([-3, 99], 8)).toEqual([0, 7]);
    expect(fitSpan([5.4, 1.6], 8)).toEqual([2, 5]);
    expect(fitSpan([4, 4], 8)).toEqual([4, 5]);
    expect(fitSpan([7, 7], 8)).toEqual([6, 7]);
    expect(fitSpan([0, 0], 1)).toEqual([0, 0]);
  });
});

describe("defaultSpan", () => {
  it("is a windowed chart's window, or every row", () => {
    expect(defaultSpan(8)).toEqual([0, 7]);
    expect(defaultSpan(8, 3)).toEqual([5, 7]);
    expect(defaultSpan(8, 20)).toEqual([0, 7]);
    expect(defaultSpan(8, 0)).toEqual([0, 7]);
  });
});

describe("zoomSpanBy", () => {
  it("zooms in around an anchor that keeps its place", () => {
    expect(zoomSpanBy([0, 8], 9, 0.5, 4)).toEqual([2, 6]);
    expect(zoomSpanBy([0, 8], 9, 0.5, 0)).toEqual([0, 4]);
    expect(zoomSpanBy([0, 8], 9, 0.5, 8)).toEqual([4, 8]);
    // No anchor: the middle.
    expect(zoomSpanBy([0, 8], 9, 0.5)).toEqual([2, 6]);
  });

  it("zooms out within the rows", () => {
    expect(zoomSpanBy([2, 6], 9, 2, 4)).toEqual([0, 8]);
    expect(zoomSpanBy([6, 8], 9, 2, 8)).toEqual([4, 8]);
  });

  it("always moves at least a row, and never below two", () => {
    expect(zoomSpanBy([0, 2], 9, 0.8)).toEqual([1, 2]);
    expect(zoomSpanBy([3, 4], 9, 0.5)).toEqual([3, 4]);
    expect(zoomSpanBy([3, 4], 9, 1.25)).toEqual([3, 5]);
    expect(zoomSpanBy([0, 8], 9, 2)).toEqual([0, 8]);
  });
});

describe("panSpan", () => {
  it("moves a span, keeping its size, as far as the ends allow", () => {
    expect(panSpan([2, 4], 8, 1)).toEqual([3, 5]);
    expect(panSpan([5, 7], 8, 1)).toEqual([5, 7]);
    expect(panSpan([0, 2], 8, -1)).toEqual([0, 2]);
    expect(panSpan([2, 4], 8, -9)).toEqual([0, 2]);
  });
});
