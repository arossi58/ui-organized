import { describe, expect, it } from "vitest";
import { stackSeries, type StackLayout } from "./stack.js";

const DATA = [
  { month: "Jan", x: 1, y: 2, z: 3 },
  { month: "Feb", x: 3, y: 1, z: null },
];
const KEYS = ["x", "y", "z"];
const bands = (layout: StackLayout) =>
  Object.fromEntries(layout.layers.map((l) => [l.key, l.bands]));

/** Each band starts where the one under it ended, in stacking order. */
function expectContiguous(layout: StackLayout, rows: number) {
  const byKey = bands(layout);
  for (let row = 0; row < rows; row++) {
    for (let i = 1; i < layout.order.length; i++) {
      expect(byKey[layout.order[i]!]![row]![0]).toBeCloseTo(
        byKey[layout.order[i - 1]!]![row]![1],
        9,
      );
    }
  }
}

describe("stackSeries", () => {
  it("stacks each series on the one before, from 0, a missing value as none", () => {
    const layout = stackSeries(DATA, KEYS);
    expect(bands(layout)).toEqual({
      x: [
        [0, 1],
        [0, 3],
      ],
      y: [
        [1, 3],
        [3, 4],
      ],
      z: [
        [3, 6],
        [4, 4],
      ],
    });
    expect(layout.order).toEqual(KEYS);
    expect(layout.extent).toEqual([0, 6]);
  });

  it("scales each row to 1 for shares", () => {
    const layout = stackSeries(DATA, KEYS, { offset: "expand" });
    const b = bands(layout);
    expect(b.x![0]![1]).toBeCloseTo(1 / 6);
    expect(b.z![0]).toEqual([0.5, 1]);
    expect(b.y![1]).toEqual([0.75, 1]);
    expect(layout.extent).toEqual([0, 1]);
  });

  it("centres each row on 0 for a stream", () => {
    expect(bands(stackSeries(DATA, KEYS, { offset: "silhouette" }))).toEqual({
      x: [
        [-3, -2],
        [-2, 1],
      ],
      y: [
        [-2, 0],
        [1, 2],
      ],
      z: [
        [0, 3],
        [2, 2],
      ],
    });
  });

  it("stacks negative values down from 0 and positive ones up", () => {
    const layout = stackSeries([{ x: 2, y: -1, z: 3 }], KEYS, { offset: "diverging" });
    expect(bands(layout)).toEqual({ x: [[0, 2]], y: [[-1, 0]], z: [[2, 5]] });
    expect(layout.extent).toEqual([-1, 5]);
  });

  it("keeps the layers in the keys' order whatever order it stacks them in", () => {
    const layout = stackSeries([{ x: 1, y: 10, z: 5 }], KEYS, { order: "insideOut" });
    expect(layout.layers.map((l) => l.key)).toEqual(KEYS);
    expect(layout.order).toEqual(["z", "x", "y"]);
    expectContiguous(layout, 1);
  });

  it("keeps a wiggling stream's bands as thick as the values", () => {
    const data = Array.from({ length: 12 }, (_, i) => ({ a: 1 + i, b: 12 - i, c: 3 + (i % 4) }));
    const layout = stackSeries(data, ["a", "b", "c"], { offset: "wiggle", order: "insideOut" });
    expectContiguous(layout, 12);
    for (const layer of layout.layers) {
      layer.bands.forEach(([start, end], row) =>
        expect(end - start).toBeCloseTo(data[row]![layer.key as "a" | "b" | "c"], 9),
      );
    }
  });

  it("has no extent with no rows", () => {
    expect(stackSeries([], KEYS).extent).toBeNull();
  });
});
