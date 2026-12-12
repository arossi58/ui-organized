import { describe, expect, it } from "vitest";
import { hexagonPath, hexbin } from "./hexbin.js";

const R = 10;
const DX = 2 * R * Math.sin(Math.PI / 3);

describe("hexbin", () => {
  it("counts points into the hexagon around them", () => {
    const bins = hexbin(
      [
        [0, 0],
        [1, 1],
        [-1, 2],
        [DX, 0],
        [DX / 2, 15],
      ],
      R,
    );
    expect(bins.map(({ x, y, count, indexes }) => [+x.toFixed(3), y, count, indexes])).toEqual([
      [0, 0, 3, [0, 1, 2]],
      [+DX.toFixed(3), 0, 1, [3]],
      [+(DX / 2).toFixed(3), 15, 1, [4]],
    ]);
  });

  it("puts every point within a hexagon's reach of its centre, and none twice", () => {
    const points = Array.from(
      { length: 500 },
      (_, i) => [(i * 7919) % 613, (i * 104729) % 397] as const,
    );
    const bins = hexbin(points, R);
    expect(bins.reduce((sum, b) => sum + b.count, 0)).toBe(points.length);
    for (const bin of bins) {
      for (const i of bin.indexes) {
        expect(Math.hypot(points[i]![0] - bin.x, points[i]![1] - bin.y)).toBeLessThanOrEqual(
          R + 1e-9,
        );
      }
    }
    // Row by row from the top, then left to right.
    const order = bins.map((b) => [b.y, b.x]);
    expect(order).toEqual([...order].sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!));
  });

  it("puts each point in the hexagon whose centre is nearest, near a corner too", () => {
    const dy = R * 1.5;
    const points = Array.from(
      { length: 2000 },
      (_, i) => [((i * 7919) % 6133) / 31, ((i * 104729) % 3971) / 23] as const,
    );
    for (const bin of hexbin(points, R)) {
      for (const i of bin.indexes) {
        const [x, y] = points[i]!;
        const row = Math.round(y / dy);
        // Every centre in the rows either side, against the bin's.
        let nearest = Infinity;
        for (let r = row - 1; r <= row + 1; r++) {
          for (let c = Math.floor(x / DX) - 1; c <= Math.ceil(x / DX) + 1; c++) {
            const cx = (c + (r & 1) / 2) * DX;
            nearest = Math.min(nearest, Math.hypot(x - cx, y - r * dy));
          }
        }
        expect(Math.hypot(x - bin.x, y - bin.y)).toBeCloseTo(nearest, 9);
      }
    }
  });

  it("skips a point that is not a number", () => {
    expect(
      hexbin(
        [
          [NaN, 0],
          [0, Infinity],
        ],
        R,
      ),
    ).toEqual([]);
  });
});

describe("hexagonPath", () => {
  it("draws a pointy-topped hexagon around 0,0", () => {
    expect(hexagonPath(R)).toBe("M0,-10L8.66,-5L8.66,5L0,10L-8.66,5L-8.66,-5Z");
  });
});
