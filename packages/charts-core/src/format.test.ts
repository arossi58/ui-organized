import { describe, expect, it } from "vitest";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  maxAbsValue,
  niceValueDomain,
  tickPrecision,
  valueTicks,
  wholeValues,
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

describe("niceValueDomain", () => {
  const rows = (values: number[]) => values.map((v) => ({ v }));

  it("widens a bar chart's extent to whole ticks, from zero", () => {
    expect(niceValueDomain(rows([31_200, 48_300]), ["v"], { zero: true })).toEqual([0, 50_000]);
  });

  it("measures stacked bars by each row's sums, below zero as well as above", () => {
    const data = [
      { a: 30_000, b: 18_300 },
      { a: -900, b: -300 },
    ];
    expect(niceValueDomain(data, ["a", "b"], { stacked: true, zero: true })).toEqual([
      -10_000, 50_000,
    ]);
  });

  it("reaches values no mark does, such as a reference line's target", () => {
    expect(niceValueDomain(rows([31, 48]), ["v"], { zero: true, include: [72] })).toEqual([0, 80]);
    expect(niceValueDomain(rows([31, 48]), ["v"], { include: [-12] })).toEqual([-20, 50]);
  });

  it("leaves an empty chart's domain to Unovis, references or not", () => {
    expect(niceValueDomain([], ["v"], { include: [100] })).toBeNull();
  });

  it("rounds both ends out past negatives", () => {
    expect(niceValueDomain(rows([-1_200, 3_400]), ["v"], { zero: true })).toEqual([-2_000, 4_000]);
  });

  it("leaves zero out of a line's domain unless the step reaches it", () => {
    expect(niceValueDomain(rows([700, 33_500]), ["v"])).toEqual([0, 35_000]);
    expect(niceValueDomain(rows([96, 104]), ["v"])).toEqual([96, 104]);
  });

  it("keeps an end the caller fixed exactly", () => {
    expect(niceValueDomain(rows([12, 48]), ["v"], { zero: true }, [undefined, 120])).toEqual([
      0, 120,
    ]);
    expect(niceValueDomain(rows([12, 48]), ["v"], {}, [5, undefined])).toEqual([5, 50]);
  });

  it("leaves no float noise on a step below one", () => {
    expect(niceValueDomain(rows([0.12, 0.3]), ["v"], { zero: true })).toEqual([0, 0.3]);
  });

  it("skips missing values, and leaves the domain to Unovis when nothing spans it", () => {
    expect(niceValueDomain([{ v: 4 }, { v: null }, { v: 9 }], ["v"])).toEqual([4, 9]);
    // One value left once the gaps are skipped: a zero-width extent.
    expect(niceValueDomain([{ v: null }, { v: 42 }, { v: "" }], ["v"])).toBeNull();
    expect(niceValueDomain([], ["v"])).toBeNull();
  });
});

describe("valueTicks", () => {
  it("is every multiple of the domain's step, both ends included", () => {
    expect(valueTicks([-5, 20])).toEqual([-5, 0, 5, 10, 15, 20]);
    expect(valueTicks([15_000, 35_000])).toEqual([15_000, 20_000, 25_000, 30_000, 35_000]);
    expect(valueTicks([0, 0.6])).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
  });

  it("never steps below 1 over whole numbers", () => {
    expect(valueTicks([1, 4])).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4]);
    expect(valueTicks([1, 4], true)).toEqual([1, 2, 3, 4]);
    expect(valueTicks([0, 100], true)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceValueDomain([{ v: 1 }, { v: 3 }], ["v"], { whole: true })).toEqual([1, 3]);
  });

  it("stops inside an end fixed off the step", () => {
    expect(valueTicks([0, 37])).toEqual([0, 10, 20, 30]);
  });
});

describe("tickPrecision", () => {
  it("raises the digits to tell ticks of a fine step apart", () => {
    expect(tickPrecision([0.025, 0.03, 0.035])).toEqual({ maximumFractionDigits: 3 });
    const nf = new Intl.NumberFormat("en-US", tickPrecision([0.0025]) as Intl.NumberFormatOptions);
    expect(nf.format(0.0025)).toBe("0.0025");
  });

  it("counts a percentage's digits after the hundredfold", () => {
    // 2.5% needs one digit, within the default two.
    expect(tickPrecision([0.025, 0.03], { style: "percent" })).toEqual({ style: "percent" });
    expect(tickPrecision([0.00125], { style: "percent" })).toEqual({
      style: "percent",
      maximumFractionDigits: 3,
    });
  });

  it("keeps the default when two digits do, and a format that sets its own", () => {
    expect(tickPrecision([0, 0.5, 1, 1.5])).toBeUndefined();
    expect(tickPrecision([0, 2500, 5000])).toBeUndefined();
    expect(tickPrecision([0.025], { maximumFractionDigits: 1 })).toEqual({
      maximumFractionDigits: 1,
    });
    const own = (v: number) => `${v}`;
    expect(tickPrecision([0.025], own)).toBe(own);
  });
});

describe("wholeValues", () => {
  it("is true when every value, included value and fixed end is a whole number", () => {
    expect(
      wholeValues(
        [
          { a: 1, b: "3" },
          { a: null, b: 2 },
        ],
        ["a", "b"],
        [5, undefined],
      ),
    ).toBe(true);
    expect(wholeValues([{ a: 1, b: 2.5 }], ["a", "b"])).toBe(false);
    expect(wholeValues([{ a: 1 }], ["a"], [0.5])).toBe(false);
    expect(wholeValues([{ a: null }], ["a"])).toBe(false);
  });
});
