/**
 * The scales' colours as marks paint them: a step's token, with a fallback for
 * a theme made before the scale tokens, and where ordered series fall on the
 * diverging scale.
 */
import { describe, expect, it } from "vitest";
import {
  divColorVar,
  divergingSeries,
  divergingStep,
  scaleColorVar,
  scaleDomain,
  scaleLegend,
  scaleStep,
  seqColorVar,
} from "./scales.js";
import { resolveSeries } from "./series.js";

describe("divergingStep", () => {
  it("spreads ordered series from one end of the scale to the other", () => {
    const steps = (n: number) => Array.from({ length: n }, (_, i) => divergingStep(i, n));
    expect(steps(1)).toEqual([5]);
    expect(steps(2)).toEqual([1, 9]);
    // An odd count puts its middle series on the grey midpoint, an even one none there.
    expect(steps(3)).toEqual([1, 5, 9]);
    expect(steps(4)).toEqual([1, 4, 6, 9]);
    expect(steps(5)).toEqual([1, 3, 5, 7, 9]);
    expect(steps(9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("the scales' colours", () => {
  it("fall back to a mix that runs the same way as the tokens", () => {
    expect(seqColorVar(7)).toBe(
      "var(--color-chart-seq-7, color-mix(in oklab, var(--color-chart-1) 100%, var(--chart-surface)))",
    );
    expect(divColorVar(1)).toBe(
      "var(--color-chart-div-1, color-mix(in oklab, var(--color-chart-7) 100%, var(--chart-surface)))",
    );
    expect(divColorVar(4)).toContain("var(--color-chart-7) 25%");
    expect(divColorVar(5)).toBe("var(--color-chart-div-5, var(--color-chart-other))");
    expect(divColorVar(6)).toContain("var(--color-chart-1) 25%");
  });

  it("colour series by their place among all of them, so hiding one repaints none", () => {
    const series = ["a", "b", "c"].map((key) => ({ key, label: key }));
    const colours = (hidden: string[]) =>
      divergingSeries(resolveSeries(series, hidden)).map((s) => /div-(\d)/.exec(s.colorVar)?.[1]);
    expect(colours(["a"])).toEqual(colours([]));
    expect(colours([])).toEqual(["1", "5", "9"]);
  });
});

describe("the scale legend's helpers", () => {
  it("run a sequential domain over the values and a diverging one mirrored about its middle", () => {
    expect(scaleDomain("sequential", [3, 10, 7])).toEqual([3, 10]);
    expect(scaleDomain("diverging", [-10, 40, 5])).toEqual([-40, 40]);
    expect(scaleDomain("diverging", [110, 130], 100)).toEqual([70, 130]);
    expect(scaleDomain("sequential", [])).toEqual([0, 0]);
    expect(scaleDomain("sequential", [Number.NaN, 4])).toEqual([4, 4]);
  });

  it("step values in equal bins, the top value on the top step, one value on the middle", () => {
    const seq = (v: number) => scaleStep("sequential", v, [0, 70]);
    expect([0, 9.9, 10, 35, 69, 70].map(seq)).toEqual([1, 1, 2, 4, 7, 7]);
    const div = (v: number) => scaleStep("diverging", v, [-45, 45]);
    // Nine bins of 10: the middle one runs from -5 to 5.
    expect([-45, -35, -5, 0, 4.9, 5, 34.9, 35, 45].map(div)).toEqual([1, 2, 5, 5, 5, 6, 8, 9, 9]);
    expect(scaleStep("sequential", 5, [5, 5])).toBe(4);
    expect(scaleStep("diverging", 0, [0, 0])).toBe(5);
    expect(scaleColorVar("sequential", 70, [0, 70])).toBe(seqColorVar(7));
    expect(scaleColorVar("diverging", -45, [-45, 45])).toBe(divColorVar(1));
  });

  it("build a legend of every step, low to high, with the ends written as the chart writes values", () => {
    const format = (v: number) => `${v}%`;
    const seq = scaleLegend("sequential", "Share", [0, 70], format);
    expect(seq).toEqual({
      kind: "sequential",
      label: "Share",
      colors: [1, 2, 3, 4, 5, 6, 7].map(seqColorVar),
      low: "0%",
      high: "70%",
    });
    const div = scaleLegend("diverging", "Change", [-40, 40], format);
    expect(div.colors).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(divColorVar));
    expect([div.low, div.middle, div.high]).toEqual(["-40%", "0%", "40%"]);
  });
});
