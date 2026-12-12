import { describe, expect, it } from "vitest";

import { marimekkoLayout } from "./marimekko.js";

describe("marimekkoLayout", () => {
  it("makes each column its share of the whole, and each cell its share of the column", () => {
    const { columns, cells, total } = marimekkoLayout([
      [60, 30, 10],
      [30, 30, 0],
      [10, 20, 10],
    ]);
    expect(total).toBe(200);
    expect(columns.map((c) => [c.x0, c.x1])).toEqual([
      [0, 0.5],
      [0.5, 0.8],
      [0.8, 1],
    ]);
    expect(columns.map((c) => c.share)).toEqual([0.5, 0.3, 0.2]);
    const online = cells.filter((c) => c.column === 0);
    expect(online.map((c) => [c.y0, c.y1])).toEqual([
      [0, 0.6],
      [0.6, 0.9],
      [0.9, 1],
    ]);
    expect(online.map((c) => c.totalShare)).toEqual([0.3, 0.15, 0.05]);
    expect(cells.find((c) => c.column === 1 && c.series === 2)).toMatchObject({
      value: 0,
      y0: 1,
      y1: 1,
      columnShare: 0,
    });
  });

  it("counts a missing, negative or non-finite value as 0", () => {
    const { columns, cells } = marimekkoLayout([
      [50, -20, null],
      [50, undefined, Number.NaN],
    ]);
    expect(columns.map((c) => c.total)).toEqual([50, 50]);
    expect(cells.map((c) => c.value)).toEqual([50, 0, 0, 50, 0, 0]);
  });

  it("gives a column worth nothing no width and no shares, and an empty whole none at all", () => {
    const some = marimekkoLayout([[10], [0], [10]]);
    expect(some.columns[1]).toMatchObject({ x0: 0.5, x1: 0.5, share: 0 });
    expect(some.cells[1]).toMatchObject({ columnShare: null, totalShare: 0 });
    const none = marimekkoLayout([[0, 0]]);
    expect(none.total).toBe(0);
    expect(none.columns[0]).toMatchObject({ x0: 0, x1: 0, share: null });
    expect(none.cells[0]).toMatchObject({ columnShare: null, totalShare: null });
    expect(marimekkoLayout([]).cells).toEqual([]);
  });
});
