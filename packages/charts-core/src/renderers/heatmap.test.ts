// @vitest-environment jsdom
/**
 * The heatmap, in jsdom: a cell per row and column, coloured by its step of
 * the scale, an empty outline where a value is missing, value labels when
 * asked, and the keyboard's steps through every cell, row by row.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's
 * size, so each cell's place is read off its attributes. Which cell the
 * pointer reads needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { GridCells } from "../custom/cells.js";
import { mountChart } from "../mount.js";
import { divColorVar, seqColorVar } from "../scales.js";
import { installChartTestDom } from "../testing.js";
import { heatmapLayout, heatmapRenderer, type HeatmapChartSpec } from "./heatmap.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** Visits by day and time of day; Tuesday evening has no row, Wednesday morning no number. */
const VISITS = [
  { day: "Mon", slot: "Morning", visits: 0 },
  { day: "Mon", slot: "Evening", visits: 70 },
  { day: "Tue", slot: "Morning", visits: 35 },
  { day: "Wed", slot: "Morning", visits: null },
  { day: "Wed", slot: "Evening", visits: 69 },
];

const HEATMAP: HeatmapChartSpec = {
  kind: "heatmap",
  data: VISITS,
  x: "slot",
  y: "day",
  value: "visits",
  valueLabel: "Visits",
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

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

const S = GridCells.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const cells = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.cell}`)].map((g) => {
    const r = g.querySelector(`.${S.fill}`)!;
    return {
      fill: r.getAttribute("fill"),
      empty: r.classList.contains(S.empty),
      x: num(r, "x"),
      y: num(r, "y"),
      width: num(r, "width"),
      height: num(r, "height"),
      label: g.querySelector(`.${S.label}`)?.textContent ?? null,
      inverse: g.querySelector(`.${S.label}`)?.classList.contains(S.inverse) ?? null,
    };
  });

describe("heatmap", () => {
  it("lays the grid out from the data: columns and rows as names first appear", () => {
    const layout = heatmapLayout(VISITS, "slot", "day", "visits");
    expect(layout.columns.map((c) => c.value)).toEqual(["Morning", "Evening"]);
    expect(layout.rows.map((r) => r.value)).toEqual(["Mon", "Tue", "Wed"]);
    expect(layout.cells.map((c) => c.value)).toEqual([0, 70, 35, null, null, 69]);
    expect(layout.domain).toEqual([0, 70]);
  });

  it("draws a cell per row and column, row by row, coloured by its step", async () => {
    const { box } = stage();
    const chart = mountChart(box, HEATMAP, heatmapRenderer);
    await settle();
    const drawn = cells(box);
    expect(drawn).toHaveLength(6);
    // 0 is the lowest step, 70 the highest, 35 the middle; 69 is in the top bin.
    expect(drawn.map((c) => c.fill)).toEqual([
      seqColorVar(1),
      seqColorVar(7),
      seqColorVar(4),
      null,
      null,
      seqColorVar(7),
    ]);
    // Rows down, columns across, each cell the same size less the gap.
    expect(drawn[1]!.x).toBeGreaterThan(drawn[0]!.x);
    expect(drawn[2]!.y).toBeGreaterThan(drawn[0]!.y);
    expect(drawn[2]!.x).toBe(drawn[0]!.x);
    expect(drawn[1]!.width).toBe(drawn[0]!.width);
    chart.destroy();
  });

  it("draws a missing value as an empty outline, never as a low step", async () => {
    const { box } = stage();
    const chart = mountChart(box, HEATMAP, heatmapRenderer);
    await settle();
    const drawn = cells(box);
    expect(drawn.map((c) => c.empty)).toEqual([false, false, false, true, true, false]);
    // Inset a half pixel, so its outline stays inside the cell's room.
    expect(drawn[3]!.width).toBeCloseTo(drawn[0]!.width - 1, 5);
    chart.destroy();
  });

  it("writes each value in its cell when asked, inverse on the strong steps", async () => {
    const { box } = stage();
    const chart = mountChart(box, HEATMAP, heatmapRenderer);
    await settle();
    expect(cells(box).every((c) => c.label === null)).toBe(true);
    chart.update({ ...HEATMAP, valueLabels: true });
    await settle();
    const drawn = cells(box);
    expect(drawn.map((c) => c.label)).toEqual(["0", "70", "35", null, null, "69"]);
    expect(drawn.map((c) => c.inverse)).toEqual([false, true, false, null, null, true]);
    chart.destroy();
  });

  it("colours signed values on the diverging scale, either side of 0", async () => {
    const { box } = stage();
    const data = [
      { region: "North", month: "Jan", change: -40 },
      { region: "North", month: "Feb", change: 0 },
      { region: "North", month: "Mar", change: 10 },
    ];
    const chart = mountChart(
      box,
      { ...HEATMAP, data, x: "month", y: "region", value: "change", colorScale: "diverging" },
      heatmapRenderer,
    );
    await settle();
    expect(cells(box).map((c) => c.fill)).toEqual([divColorVar(1), divColorVar(5), divColorVar(6)]);
    chart.destroy();
  });

  it("steps through every cell from the keyboard, row by row, and says each", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, HEATMAP, heatmapRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Mon, Morning. Visits: 0");
    press("ArrowRight");
    press("ArrowRight");
    expect(live.textContent).toBe("Tue, Morning. Visits: 35");
    press("ArrowRight");
    // A missing cell is a step too, as the table lists it.
    expect(live.textContent).toBe("Tue, Evening. Visits: –");
    const active = box.querySelectorAll(".chart__mark--active");
    expect(active).toHaveLength(1);
    expect(active[0]!.classList.contains(S.cell)).toBe(true);
    press("End");
    expect(live.textContent).toBe("Wed, Evening. Visits: 69");
    press("Escape");
    expect(box.querySelectorAll(".chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("has no steps without readouts", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...HEATMAP, tooltip: false }, heatmapRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("");
    chart.destroy();
  });
});
