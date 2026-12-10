/**
 * The scales' colours as marks paint them: a step's token, with a fallback for
 * a theme made before the scale tokens, and where ordered series fall on the
 * diverging scale.
 */
import { describe, expect, it } from "vitest";
import { divColorVar, divergingSeries, divergingStep, seqColorVar } from "./scales.js";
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
