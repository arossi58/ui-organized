// @vitest-environment jsdom
/**
 * A scatter's hexbin variant, in jsdom: hexagons tiled in the axes' units,
 * each counting the points inside it, coloured on the sequential scale, and
 * stepped through by the keyboard in the table's order.
 *
 * jsdom lays nothing out, so which hexagon the pointer reads is left to the
 * browser tests (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { HexagonMarks } from "../custom/hexagons.js";
import { scatterChartModel } from "../models/scatter.js";
import { mountChart } from "../mount.js";
import { seqColorVar } from "../scales.js";
import { installChartTestDom } from "../testing.js";
import { hexbinLayout, hexbinOn } from "./hexbin.js";
import { scatterRenderer, type ScatterChartSpec } from "./scatter.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** 300 points on a seeded walk: dense in the middle, thin at the edges. */
const POINTS = (() => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 300 }, (_, i) => {
    const u = (random() + random() + random()) / 3;
    const v = (random() + random()) / 2;
    return {
      id: i, // Off the hexagons' upright edges, which fall on round values.
      distance: +(u * 10).toFixed(2) + 0.003,
      minutes: +(10 + v * 50 + u * 20).toFixed(1),
    };
  });
})();

const HEXBIN: ScatterChartSpec = {
  kind: "scatter",
  data: POINTS,
  x: "distance",
  y: "minutes",
  variant: "hexbin",
  hexbinColumns: 10,
  height: 240,
  locale: "en-US",
};

/** Whether a point is inside a polygon, by the even-odd rule. */
function inside(
  [x, y]: readonly [number, number],
  corners: readonly (readonly [number, number])[],
) {
  let hit = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [xi, yi] = corners[i]!;
    const [xj, yj] = corners[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

describe("hexbin layout", () => {
  const layout = hexbinLayout(HEXBIN);

  it("counts every point once, in the hexagon it falls in", () => {
    expect(layout.cells.reduce((n, c) => n + c.count, 0)).toBe(POINTS.length);
    for (const cell of layout.cells) {
      const held = POINTS.filter((p) => inside([p.distance, p.minutes], cell.corners));
      expect(held.length, cell.key).toBe(cell.count);
    }
  });

  it("orders the cells row by row from the top, left to right", () => {
    for (let i = 1; i < layout.cells.length; i++) {
      const [a, b] = [layout.cells[i - 1]!, layout.cells[i]!];
      if (Math.abs(a.y - b.y) < 1e-9) expect(b.x).toBeGreaterThan(a.x);
      else expect(b.y).toBeLessThan(a.y);
    }
  });

  it("tiles: neighbours in a row share an edge, about ten hexagons across", () => {
    const [x0, x1] = layout.xDomain!;
    const across = (x1 - x0) / 10;
    let shared = 0;
    for (const a of layout.cells) {
      const b = layout.cells.find(
        (c) => Math.abs(c.y - a.y) < 1e-9 && Math.abs(c.x - a.x - across) < 1e-9,
      );
      if (!b) continue;
      shared++;
      // Its upper-right corner is the next one's upper-left, and so below.
      expect(b.corners[5]![0]).toBeCloseTo(a.corners[1]![0], 9);
      expect(b.corners[5]![1]).toBeCloseTo(a.corners[1]![1], 9);
      expect(b.corners[4]![0]).toBeCloseTo(a.corners[2]![0], 9);
      expect(b.corners[4]![1]).toBeCloseTo(a.corners[2]![1], 9);
    }
    expect(shared).toBeGreaterThan(5);
    // Each extent stays inside the plot.
    for (const c of layout.cells) {
      expect(c.x0).toBeGreaterThanOrEqual(x0);
      expect(c.x1).toBeLessThanOrEqual(x1);
      expect(c.x1 - c.x0).toBeLessThanOrEqual(across + 1e-9);
    }
  });

  it("is worked out once per data and options", () => {
    expect(hexbinLayout(HEXBIN)).toBe(layout);
    expect(hexbinLayout({ ...HEXBIN, hexbinColumns: 12 })).not.toBe(layout);
  });

  it("needs a number x: a date or a category draws points", () => {
    expect(hexbinOn(HEXBIN)).toBe(true);
    expect(hexbinOn({ ...HEXBIN, variant: "points" })).toBe(false);
    expect(hexbinOn({ ...HEXBIN, data: [{ distance: "far", minutes: 3 }] })).toBe(false);
  });
});

/** The frame's stage, as an adapter renders it, with a plot box `width` px wide. */
function stage(width = 480) {
  const root = document.body.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const box = root.appendChild(document.createElement("div"));
  box.className = "chart__plot";
  Object.defineProperty(box, "clientWidth", { configurable: true, value: width });
  const surface = root.appendChild(document.createElement("div"));
  surface.className = "chart__focus";
  surface.tabIndex = 0;
  const live = root.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const press = (key: string) =>
    surface.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  return { box, live, press };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
const hexagons = (el: HTMLElement) => [
  ...el.querySelectorAll<SVGPathElement>(`.${HexagonMarks.selectors.hexagon}`),
];

describe("hexbin scatter", () => {
  it("draws a hexagon per cell, coloured by its count on the sequential scale", async () => {
    const { box } = stage();
    const chart = mountChart(box, HEXBIN, scatterRenderer);
    await settle();
    const layout = hexbinLayout(HEXBIN);
    const drawn = hexagons(box);
    expect(drawn).toHaveLength(layout.cells.length);
    // Six corners each, and no scatter points.
    expect(drawn[0]!.getAttribute("d")).toMatch(/^M[^L]+(L[^L]+){5}Z$/);
    expect(box.querySelectorAll('[class*="-point"]')).toHaveLength(0);
    const fills = new Map(drawn.map((p, i) => [layout.cells[i]!.count, p.getAttribute("fill")]));
    const [low, high] = layout.countDomain;
    expect(fills.get(high)).toBe(seqColorVar(7));
    expect(fills.get(low)).toBe(seqColorVar(1));
    chart.destroy();
  });

  it("steps through the cells in the table's order, with each one's extent and count", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, HEXBIN, scatterRenderer);
    await settle();
    const model = scatterChartModel({ ...HEXBIN }, []);
    const first = model.table.rows[0]!;
    press("Home");
    expect(live.textContent).toBe(
      `distance: ${first.header}, minutes: ${first.cells[0]}. Count: ${first.cells[1]}`,
    );
    expect(hexagons(box).filter((h) => h.classList.contains("chart__mark--active"))).toHaveLength(
      1,
    );
    press("End");
    const last = model.table.rows.at(-1)!;
    expect(live.textContent).toBe(
      `distance: ${last.header}, minutes: ${last.cells[0]}. Count: ${last.cells[1]}`,
    );
    chart.destroy();
  });

  it("swaps to points and back when the variant changes", async () => {
    const { box } = stage();
    const chart = mountChart(box, HEXBIN, scatterRenderer);
    await settle();
    chart.update({ ...HEXBIN, variant: "points" });
    await settle();
    expect(hexagons(box)).toHaveLength(0);
    expect(box.querySelectorAll('[class*="-point"]').length).toBeGreaterThan(0);
    chart.update(HEXBIN);
    await settle();
    expect(hexagons(box).length).toBeGreaterThan(0);
    chart.destroy();
  });
});

describe("scatterChartModel, hexbin", () => {
  const INPUT = {
    data: POINTS,
    x: "distance",
    y: "minutes",
    xLabel: "Distance",
    yLabel: "Minutes",
    countLabel: "Deliveries",
    group: "id",
    size: "minutes",
    variant: "hexbin" as const,
    hexbinColumns: 10,
    height: 240,
    locale: "en-US",
  };

  it("lists each hexagon by its extents and count, and keys the count's scale", () => {
    const model = scatterChartModel(INPUT, []);
    const layout = hexbinLayout(INPUT);
    expect(model.table.indexLabel).toBe("Distance");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Minutes", "Deliveries"]);
    expect(model.table.rows).toHaveLength(layout.cells.length);
    // A tenth of the axis across, written to the place that tells edges apart.
    expect(model.table.rows[0]!.header).toMatch(/^\d+(\.\d)?–\d+(\.\d)?$/);
    expect(model.table.rows[0]!.cells[1]).toBe(`${layout.cells[0]!.count}`);
    // A group and a size are left out: no group legend, the scale's instead.
    expect(model.legendItems).toBeNull();
    expect(model.scale).toMatchObject({
      kind: "sequential",
      label: "Deliveries",
      low: `${layout.countDomain[0]}`,
      high: `${layout.countDomain[1]}`,
    });
    expect(model.scale!.colors).toHaveLength(7);
    expect(model.nextHidden("1")).toBeNull();
    expect(model.readouts).toBe(true);
  });

  it("is empty with no points, and points again without the variant", () => {
    const empty = scatterChartModel({ ...INPUT, data: [] }, []);
    expect(empty.isEmpty).toBe(true);
    expect(empty.scale).toBeNull();
    expect(empty.readouts).toBe(false);
    const points = scatterChartModel({ ...INPUT, variant: "points", group: undefined }, []);
    expect(points.table.rows).toHaveLength(POINTS.length);
    expect(points.scale).toBeUndefined();
  });
});
