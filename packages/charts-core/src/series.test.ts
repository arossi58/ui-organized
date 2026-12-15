import { describe, expect, it } from "vitest";
import {
  BRAND_SLOTS,
  CHART_SLOTS,
  DONUT_SLOTS,
  chartColorVar,
  donutCategories,
  paletteSlots,
  resolveSeries,
  toggleHidden,
  visibleSeries,
} from "./series.js";

const SERIES = [
  { key: "a", label: "A" },
  { key: "b", label: "B" },
  { key: "c", label: "C" },
];

describe("resolveSeries", () => {
  it("gives each series the slot of its position", () => {
    expect(resolveSeries(SERIES).map((s) => s.colorVar)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
  });

  it("keeps every colour when one is hidden: colour follows the series, never its rank", () => {
    const shown = visibleSeries(resolveSeries(SERIES, ["b"]));
    expect(shown.map((s) => [s.key, s.colorVar])).toEqual([
      ["a", "var(--color-chart-1)"],
      ["c", "var(--color-chart-3)"],
    ]);
  });

  it("lets an explicit slot win", () => {
    expect(resolveSeries([{ key: "a", label: "A", color: 5 }])[0]!.colorVar).toBe(chartColorVar(5));
  });

  it("draws series past the fourteenth in the other grey, never a generated hue", () => {
    const many = Array.from({ length: CHART_SLOTS + 2 }, (_, i) => ({
      key: `s${i}`,
      label: `S${i}`,
    }));
    const colours = resolveSeries(many).map((s) => s.color);
    expect(CHART_SLOTS).toBe(14);
    expect(colours).toEqual([...Array.from({ length: 14 }, (_, i) => i + 1), "other", "other"]);
  });
});

describe("toggleHidden", () => {
  it("hides and shows", () => {
    expect(toggleHidden(SERIES, [], "a")).toEqual(["a"]);
    expect(toggleHidden(SERIES, ["a"], "a")).toEqual([]);
  });

  it("never hides the last visible series", () => {
    expect(toggleHidden(SERIES, ["a", "b"], "c")).toEqual(["a", "b"]);
  });
});

describe("donutCategories", () => {
  const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `c${i}`, v: n - i }));

  it("gives each category its slot in data order", () => {
    expect(donutCategories(rows(3), "name", "v").map((c) => c.color)).toEqual([1, 2, 3]);
  });

  it("folds the smallest into Other past eight, though the palette has more", () => {
    expect(DONUT_SLOTS).toBe(8);
    const cats = donutCategories(rows(10), "name", "v");
    expect(cats).toHaveLength(8);
    expect(cats.at(-1)).toMatchObject({
      key: "__other",
      label: "Other",
      color: "other",
      value: 3 + 2 + 1,
    });
    expect(cats.slice(0, 7).map((c) => c.color)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("gives the brand palette the categorical palette's size: it carries on past the four shades", () => {
    expect(paletteSlots("brand")).toBe(CHART_SLOTS);
    expect(paletteSlots("categorical")).toBe(CHART_SLOTS);
    expect(paletteSlots(undefined)).toBe(CHART_SLOTS);
    const cats = donutCategories(rows(6), "name", "v", [], "Other", paletteSlots("brand"));
    expect(cats.map((c) => c.color)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(donutCategories(rows(10), "name", "v", [], "Other", paletteSlots("brand"))).toHaveLength(
      8,
    );
  });

  it("still folds past the palette's size when it has fewer than eight", () => {
    const cats = donutCategories(rows(6), "name", "v", [], "Other", BRAND_SLOTS);
    expect(cats.map((c) => c.color)).toEqual([1, 2, 3, "other"]);
    expect(cats.at(-1)!.value).toBe(3 + 2 + 1);
    expect(donutCategories(rows(4), "name", "v", [], "Other", BRAND_SLOTS)).toHaveLength(4);
  });

  it("keeps slots when a category is hidden", () => {
    const cats = donutCategories(rows(3), "name", "v", ["c0"]);
    expect(cats.map((c) => [c.key, c.color, c.hidden])).toEqual([
      ["c0", 1, true],
      ["c1", 2, false],
      ["c2", 3, false],
    ]);
  });
});
