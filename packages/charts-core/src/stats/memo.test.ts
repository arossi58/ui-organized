import { describe, expect, it, vi } from "vitest";
import { cached, column, sortedColumn } from "./memo.js";

describe("cached", () => {
  it("computes once per data object and key", () => {
    const data = [{ v: 1 }];
    const compute = vi.fn(() => ({ result: true }));
    const first = cached(data, "a", compute);
    expect(cached(data, "a", compute)).toBe(first);
    expect(compute).toHaveBeenCalledTimes(1);
    cached(data, "b", compute);
    cached([{ v: 1 }], "a", compute);
    expect(compute).toHaveBeenCalledTimes(3);
  });
});

describe("column", () => {
  const data = [{ v: 3 }, { v: "1" }, { v: null }, { v: "n/a" }, { v: 2 }];

  it("reads a field's numbers in row order, once", () => {
    expect(column(data, "v")).toEqual([3, 1, 2]);
    expect(column(data, "v")).toBe(column(data, "v"));
    expect(Object.isFrozen(column(data, "v"))).toBe(true);
  });

  it("and sorts them", () => {
    expect(sortedColumn(data, "v")).toEqual([1, 2, 3]);
    expect(column(data, "v")).toEqual([3, 1, 2]);
  });
});
