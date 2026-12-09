import { describe, expect, it } from "vitest";
import { legendItems, showLegend } from "./legend.js";
import { resolveSeries } from "./series.js";

describe("showLegend", () => {
  it("shows for two or more series under auto, never for one", () => {
    expect(showLegend("auto", 1)).toBe(false);
    expect(showLegend("auto", 2)).toBe(true);
    expect(showLegend(undefined, 3)).toBe(true);
    expect(showLegend(false, 3)).toBe(false);
    expect(showLegend(true, 1)).toBe(true);
  });
});

describe("legendItems", () => {
  it("keys lines with a line and bars with a square, and locks the last visible entry", () => {
    const series = resolveSeries(
      [
        { key: "a", label: "A" },
        { key: "b", label: "B" },
      ],
      ["b"],
    );
    expect(legendItems(series, "line").map((i) => [i.shape, i.hidden, i.locked])).toEqual([
      ["line", false, true],
      ["line", true, false],
    ]);
    expect(legendItems(series, "bar")[0]!.shape).toBe("rect");
    expect(legendItems(series, "donut")[0]!.shape).toBe("rect");
    expect(legendItems(series, "area")[0]!.shape).toBe("line");
  });
});
