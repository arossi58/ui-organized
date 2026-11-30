import { describe, expect, it } from "vitest";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  maxAbsValue,
} from "./format.js";

describe("inferIndexType", () => {
  it("reads numbers, dates and categories from the data, not from how strings look", () => {
    expect(inferIndexType([{ x: 1 }, { x: 2 }], "x")).toBe("number");
    expect(inferIndexType([{ x: new Date(0) }], "x")).toBe("date");
    expect(inferIndexType([{ x: "Jan" }, { x: "Feb" }], "x")).toBe("category");
    expect(inferIndexType([{ x: "2024-01-01" }], "x")).toBe("category");
    expect(inferIndexType([], "x")).toBe("category");
  });
});

describe("axisValueFormatter", () => {
  it("writes ticks in full under 10,000 and compact from there, one style per axis", () => {
    expect(axisValueFormatter(8000, undefined, "en-US")(8000)).toBe("8,000");
    const compact = axisValueFormatter(24_000, undefined, "en-US");
    expect([compact(0), compact(10_000), compact(20_000)]).toEqual(["0", "10K", "20K"]);
  });

  it("uses a function format as given", () => {
    expect(axisValueFormatter(1e6, (v) => `£${v}`)(5)).toBe("£5");
  });
});

describe("formatValue and formatIndex", () => {
  it("writes a gap as an en dash", () => {
    expect(formatValue(null)).toBe("–");
    expect(formatValue(Number.NaN)).toBe("–");
  });

  it("applies Intl options and locales", () => {
    expect(formatValue(0.25, { style: "percent" }, "en-US")).toBe("25%");
    expect(
      formatIndex(
        new Date(Date.UTC(2026, 0, 5)),
        "date",
        { month: "short", timeZone: "UTC" },
        "en-US",
      ),
    ).toBe("Jan");
    expect(formatIndex("Q1", "category")).toBe("Q1");
  });
});

describe("maxAbsValue", () => {
  const data = [
    { a: 4, b: -6 },
    { a: 9, b: 3 },
  ];
  it("takes the largest magnitude of any series", () => {
    expect(maxAbsValue(data, ["a", "b"])).toBe(9);
  });
  it("sums a stack's sides separately", () => {
    expect(maxAbsValue(data, ["a", "b"], true)).toBe(12);
  });
});
