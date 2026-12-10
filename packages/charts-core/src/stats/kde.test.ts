import { describe, expect, it } from "vitest";
import { kernelDensity, silvermanBandwidth } from "./kde.js";

/** The curve's area, by the trapezoid rule. */
const area = (points: { x: number; density: number }[]) =>
  points
    .slice(1)
    .reduce((sum, p, i) => sum + ((p.x - points[i]!.x) * (p.density + points[i]!.density)) / 2, 0);

describe("silvermanBandwidth", () => {
  it("is 0.9 × min(σ, IQR / 1.34) × n^-1/5", () => {
    // σ = 1.581, IQR / 1.34 = 1.493: the IQR is the smaller.
    expect(silvermanBandwidth([1, 2, 3, 4, 5])).toBeCloseTo(0.9 * (2 / 1.34) * 5 ** -0.2, 6);
  });

  it("is 1 for a sample with no spread", () => {
    expect(silvermanBandwidth([7])).toBe(1);
    expect(silvermanBandwidth([7, 7, 7])).toBe(1);
  });
});

describe("kernelDensity", () => {
  const values = [1, 2, 2.5, 3, 3.2, 4, 6, 7.5];

  it("has an area of 1 over its default span", () => {
    expect(area(kernelDensity(values, { points: 400 }))).toBeCloseTo(1, 2);
  });

  it("reads a fixed grid, ends included", () => {
    const points = kernelDensity(values, { domain: [0, 10], points: 11 });
    expect(points.map((p) => p.x)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("draws symmetric data as a symmetric curve, highest in the middle", () => {
    const points = kernelDensity([-2, -1, 0, 1, 2], { points: 21 });
    const densities = points.map((p) => p.density);
    densities.forEach((d, i) => expect(d).toBeCloseTo(densities[densities.length - 1 - i]!, 12));
    expect(Math.max(...densities)).toBe(densities[10]);
  });

  it("is a unit normal around a single value", () => {
    const [peak] = kernelDensity([5], { domain: [5, 6], points: 2 });
    expect(peak!.density).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 12);
  });

  it("reads only the values near each point, with no change to the curve", () => {
    const spread = Array.from({ length: 300 }, (_, i) => ((i * 7919) % 1000) / 10);
    const h = 2;
    const naive = (x: number) =>
      spread.reduce((sum, v) => sum + Math.exp(-0.5 * ((x - v) / h) ** 2), 0) /
      (spread.length * h * Math.sqrt(2 * Math.PI));
    for (const p of kernelDensity(spread, { bandwidth: h, points: 50 })) {
      expect(p.density).toBeCloseTo(naive(p.x), 12);
    }
  });

  it("has no curve for no values", () => {
    expect(kernelDensity([])).toEqual([]);
  });
});
