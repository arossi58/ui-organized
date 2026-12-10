import { describe, expect, it } from "vitest";
import { binValues, MAX_BINS } from "./bin.js";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const total = (bins: { count: number }[]) => bins.reduce((sum, b) => sum + b.count, 0);

describe("binValues", () => {
  it("has nothing to bin in no values, or none that are numbers", () => {
    expect(binValues([])).toEqual([]);
    expect(binValues([NaN, Infinity])).toEqual([]);
  });

  it("bins a hundred values into Sturges' count at round edges", () => {
    // Sturges asks for 8; d3 rounds to steps of 10 over 0–100.
    const bins = binValues(range(100), { method: "sturges" });
    expect(bins.map((b) => b.x0)).toEqual(range(10).map((i) => i * 10));
    expect(bins.every((b) => b.count === 10)).toBe(true);
    expect(bins.at(-1)!.x1).toBe(100);
  });

  it("keeps every bin one width when the highest value falls on an edge", () => {
    const bins = binValues(range(11), { method: { count: 10 } });
    expect(bins).toHaveLength(11);
    expect(bins.at(-1)).toEqual({ x0: 10, x1: 11, count: 1 });
    expect(bins.every((b) => b.x1 - b.x0 === 1)).toBe(true);
  });

  it("covers every value once, in bins that meet edge to edge", () => {
    const values = range(200).map((i) => ((i * 37) % 101) / 10);
    const bins = binValues(values);
    expect(total(bins)).toBe(200);
    for (let i = 1; i < bins.length; i++) expect(bins[i]!.x0).toBe(bins[i - 1]!.x1);
  });

  it("takes the larger of Freedman–Diaconis and Sturges by default", () => {
    // Ten values: Freedman–Diaconis asks for 3 bins, Sturges for 5.
    const values = range(10).map((i) => i + 1);
    expect(binValues(values)).toEqual(binValues(values, { method: { count: 5 } }));
    expect(binValues(values, { method: "fd" })).toEqual(
      binValues(values, { method: { count: 3 } }),
    );
  });

  it("bins at multiples of a width, from an anchor", () => {
    expect(binValues([0.2, 2.6, 4.9, 5, 7.4], { method: { width: 2.5 } })).toEqual([
      { x0: 0, x1: 2.5, count: 1 },
      { x0: 2.5, x1: 5, count: 2 },
      { x0: 5, x1: 7.5, count: 2 },
    ]);
    expect(binValues([1, 2, 3, 4], { method: { width: 2, anchor: 1 } })).toEqual([
      { x0: 1, x1: 3, count: 2 },
      { x0: 3, x1: 5, count: 2 },
    ]);
  });

  it("leaves out values beyond a given domain, and bins the whole domain", () => {
    expect(binValues([-5, 1, 2, 3, 50], { method: { width: 5 }, domain: [0, 10] })).toEqual([
      { x0: 0, x1: 5, count: 3 },
      { x0: 5, x1: 10, count: 0 },
    ]);
  });

  it("puts values that are all the same in one bin around them", () => {
    expect(binValues([4, 4, 4])).toEqual([{ x0: 3.5, x1: 4.5, count: 3 }]);
    expect(binValues([4, 4, 4], { method: { width: 2 } })).toEqual([{ x0: 4, x1: 6, count: 3 }]);
  });

  it("never draws more bars than a histogram can show", () => {
    expect(binValues(range(1000), { method: { count: 1000 } })).toEqual(
      binValues(range(1000), { method: { count: MAX_BINS } }),
    );
    // A width that would make a hundred thousand bins falls back to the default.
    expect(binValues(range(1000), { method: { width: 0.01 } })).toEqual(binValues(range(1000)));
  });
});
