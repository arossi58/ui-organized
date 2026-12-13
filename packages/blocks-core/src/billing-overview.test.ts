import { describe, expect, it } from "vitest";
import {
  billingCardHeadingLevel,
  billingColumns,
  blockBillingOverviewStyles,
  usageMeterKey,
  usageMeterPercent,
  usageMeterTone,
} from "./billing-overview.js";

describe("BillingOverview", () => {
  it("defaults to two columns, and names one", () => {
    expect(blockBillingOverviewStyles()).toBe(
      "block-billing-overview block-billing-overview--cols-2",
    );
    expect(blockBillingOverviewStyles({ columns: 1 })).toBe(
      "block-billing-overview block-billing-overview--cols-1",
    );
  });

  it("lays out one column when there is nothing for the second", () => {
    expect(billingColumns(undefined, true)).toBe(2);
    expect(billingColumns(2, true)).toBe(2);
    expect(billingColumns(1, true)).toBe(1);
    expect(billingColumns(2, false)).toBe(1);
    expect(billingColumns(undefined, false)).toBe(1);
  });

  it("puts a card's title one level under the block's, when it has one", () => {
    expect(billingCardHeadingLevel(2, true)).toBe(3);
    expect(billingCardHeadingLevel(2, false)).toBe(2);
    expect(billingCardHeadingLevel(1, true)).toBe(2);
    expect(billingCardHeadingLevel(6, true)).toBe(6);
    expect(billingCardHeadingLevel(6, false)).toBe(6);
  });

  it("keys a meter by its id, or its label", () => {
    expect(usageMeterKey({ label: "Seats" })).toBe("Seats");
    expect(usageMeterKey({ id: "seats", label: "Seats" })).toBe("seats");
  });

  it("measures a meter against its allowance, as a whole number", () => {
    expect(usageMeterPercent({ value: 8, max: 10 })).toBe(80);
    expect(usageMeterPercent({ value: 1, max: 3 })).toBe(33);
    expect(usageMeterPercent({ value: 2, max: 3 })).toBe(67);
    expect(usageMeterPercent({ value: 0, max: 10 })).toBe(0);
    expect(usageMeterPercent({ value: -4, max: 10 })).toBe(0);
  });

  it("draws a meter at or over its allowance full, and never further", () => {
    expect(usageMeterPercent({ value: 10, max: 10 })).toBe(100);
    expect(usageMeterPercent({ value: 14, max: 10 })).toBe(100);
  });

  it("never rounds a little used down to nothing, or nearly all up to full", () => {
    expect(usageMeterPercent({ value: 1, max: 1000 })).toBe(1);
    expect(usageMeterPercent({ value: 999, max: 1000 })).toBe(99);
  });

  it("has nothing to measure without an allowance", () => {
    expect(usageMeterPercent({ value: 8 })).toBeNull();
    expect(usageMeterPercent({ value: 8, max: 0 })).toBeNull();
    expect(usageMeterPercent({ value: 8, max: -1 })).toBeNull();
    expect(usageMeterPercent({ value: 8, max: Number.NaN })).toBeNull();
    expect(usageMeterPercent({ value: 8, max: Number.POSITIVE_INFINITY })).toBeNull();
    expect(usageMeterPercent({ value: Number.NaN, max: 10 })).toBe(0);
  });

  it("draws a meter in the caution colour at or over its allowance only", () => {
    expect(usageMeterTone({ value: 8, max: 10 })).toBe("default");
    expect(usageMeterTone({ value: 999, max: 1000 })).toBe("default");
    expect(usageMeterTone({ value: 10, max: 10 })).toBe("warning");
    expect(usageMeterTone({ value: 12, max: 10 })).toBe("warning");
    expect(usageMeterTone({ value: 12 })).toBe("default");
  });
});
