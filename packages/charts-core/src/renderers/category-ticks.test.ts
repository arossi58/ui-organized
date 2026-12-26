// @vitest-environment jsdom
/**
 * Long category axes: how many ticks each chart hands Unovis (#284).
 *
 * Unovis' label fitting grows with the square of the ticks it is given, so an
 * axis of thousands of categories took seconds to draw. Every category axis is
 * given at most MAX_CATEGORY_TICKS of them, an even set from the first, unless
 * its labels stack and all have room.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { mountChart } from "../mount.js";
import type { ChartRenderer } from "../renderer.js";
import { installChartTestDom } from "../testing.js";
import { categoryTicks, MAX_CATEGORY_TICKS, SIDE_BY_SIDE_THINNING } from "./category-labels.js";
import { composedRenderer } from "./composed.js";
import { distributionRenderer } from "./distribution.js";
import { dotRenderer } from "./dot.js";
import { funnelRenderer } from "./funnel.js";
import { ganttRenderer } from "./gantt.js";
import { heatmapRenderer } from "./heatmap.js";
import { waterfallRenderer } from "./waterfall.js";
import { xyRenderer } from "./xy.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const SHOWN = { tickTextHideOverlapping: false, tickTextAdaptiveSets: false };

describe("categoryTicks", () => {
  it("gives every category while there are no more than the cap", () => {
    expect(categoryTicks(5, SIDE_BY_SIDE_THINNING)).toEqual([0, 1, 2, 3, 4]);
    expect(categoryTicks(MAX_CATEGORY_TICKS, SIDE_BY_SIDE_THINNING)).toHaveLength(
      MAX_CATEGORY_TICKS,
    );
    expect(categoryTicks(0, SIDE_BY_SIDE_THINNING)).toEqual([]);
  });

  it("gives every s-th from the first past the cap, the fewest strides that fit", () => {
    expect(categoryTicks(10, SIDE_BY_SIDE_THINNING, 4)).toEqual([0, 3, 6, 9]);
    expect(categoryTicks(9, SIDE_BY_SIDE_THINNING, 4)).toEqual([0, 3, 6]);
    expect(categoryTicks(8, SIDE_BY_SIDE_THINNING, 4)).toEqual([0, 2, 4, 6]);
    const five = categoryTicks(5000, SIDE_BY_SIDE_THINNING);
    expect(five).toHaveLength(MAX_CATEGORY_TICKS);
    expect(five.slice(0, 3)).toEqual([0, 25, 50]);
  });

  it("never thins stacked labels that all have room", () => {
    expect(categoryTicks(500, SHOWN)).toHaveLength(500);
  });
});

/** The frame's stage, as an adapter renders it, with a plot box `width` px wide. */
function stage(width = 480) {
  const figure = document.body.appendChild(document.createElement("figure"));
  const root = figure.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const plot = root.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  // jsdom lays nothing out; Unovis sizes the plot from this.
  Object.defineProperty(plot, "clientWidth", { configurable: true, value: width });
  return plot;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/**
 * The labelled ticks along one axis: an x axis' sit at `translate(x,0)`, a y
 * axis' at `translate(0,y)`. A grid's ticks are the same positions with no text.
 */
function ticksAlong(plot: HTMLElement, axis: "x" | "y"): number {
  return [...plot.querySelectorAll<SVGGElement>("g.tick")].filter((tick) => {
    const at = /^translate\((-?[\d.]+),(-?[\d.]+)\)$/.exec(tick.getAttribute("transform") ?? "");
    if (!at || !tick.querySelector("text")?.textContent) return false;
    return axis === "y" ? Number(at[1]) === 0 : Number(at[2]) === 0;
  }).length;
}

const N = 1000;
const names = (prefix: string) => Array.from({ length: N }, (_, i) => `${prefix} ${i + 1}`);
const day = (d: number) => new Date(2026, 0, 1).getTime() + d * 86_400_000;

/** One chart of each kind with a category axis of `N`, and the axis it is on. */
interface Long {
  name: string;
  mount: (plot: HTMLElement) => { destroy(): void };
  axis: "x" | "y";
}
function long<S>(name: string, spec: S, renderer: ChartRenderer<S>, axis: "x" | "y"): Long {
  return { name, mount: (plot) => mountChart(plot, spec, renderer), axis };
}
const LONG: Long[] = [
  long(
    "line",
    {
      kind: "line",
      data: names("Step").map((step, i) => ({ step, value: i % 17 })),
      index: "step",
      series: [{ key: "value", label: "Value" }],
      height: 240,
      locale: "en-US",
    },
    xyRenderer,
    "x",
  ),
  long(
    "horizontal bar, rows too short for their names",
    {
      kind: "bar",
      orientation: "horizontal",
      data: names("Store").map((store, i) => ({ store, value: i % 17 })),
      index: "store",
      series: [{ key: "value", label: "Value" }],
      height: 240,
      locale: "en-US",
    },
    xyRenderer,
    "y",
  ),
  long(
    "composed",
    {
      kind: "composed",
      data: names("Week").map((week, i) => ({ week, visits: i % 17, rate: (i % 5) / 10 })),
      index: "week",
      series: [
        { key: "visits", label: "Visits", type: "bar" },
        { key: "rate", label: "Rate", type: "line" },
      ],
      height: 240,
      locale: "en-US",
    },
    composedRenderer,
    "x",
  ),
  long(
    "waterfall",
    {
      kind: "waterfall",
      data: names("Line").map((line, i) => ({ line, amount: (i % 7) - 3 })),
      index: "line",
      value: "amount",
      height: 240,
      locale: "en-US",
    },
    waterfallRenderer,
    "x",
  ),
  long(
    "funnel, stages stacked",
    {
      kind: "funnel",
      data: names("Stage").map((stage, i) => ({ stage, people: N - i })),
      index: "stage",
      value: "people",
      height: 240,
      locale: "en-US",
    },
    funnelRenderer,
    "y",
  ),
  long(
    "dot plot, rows stacked",
    {
      kind: "dot",
      data: names("Store").map((store, i) => ({ store, now: i % 17 })),
      index: "store",
      series: [{ key: "now", label: "Now" }],
      height: 240,
      locale: "en-US",
    },
    dotRenderer,
    "y",
  ),
  long(
    "heatmap columns",
    {
      kind: "heatmap",
      data: names("Slot").map((slot, i) => ({ slot, day: "Mon", visits: i % 17 })),
      x: "slot",
      y: "day",
      value: "visits",
      height: 240,
      locale: "en-US",
    },
    heatmapRenderer,
    "x",
  ),
  long(
    "heatmap rows",
    {
      kind: "heatmap",
      data: names("Day").map((day, i) => ({ slot: "9am", day, visits: i % 17 })),
      x: "slot",
      y: "day",
      value: "visits",
      height: 240,
      locale: "en-US",
    },
    heatmapRenderer,
    "y",
  ),
  long(
    "gantt",
    {
      kind: "gantt",
      data: names("Task").map((task, i) => ({ task, start: day(i % 30), end: day((i % 30) + 2) })),
      index: "task",
      start: "start",
      end: "end",
      height: 240,
      locale: "en-US",
    },
    ganttRenderer,
    "y",
  ),
  long(
    "distribution",
    {
      kind: "distribution",
      data: names("Group").map((group, i) => ({ group, minutes: i % 17 })),
      index: "group",
      value: "minutes",
      height: 240,
      locale: "en-US",
    },
    distributionRenderer,
    "x",
  ),
];

describe("a long category axis", () => {
  it.each(LONG)("$name: hands Unovis no more than the cap", async ({ mount, axis }) => {
    const plot = stage();
    const chart = mount(plot);
    await settle();
    expect(ticksAlong(plot, axis)).toBe(MAX_CATEGORY_TICKS);
    chart.destroy();
  });

  it("a short one keeps a tick for every category", async () => {
    const plot = stage();
    const chart = mountChart(plot, {
      kind: "line",
      data: names("Step")
        .slice(0, 60)
        .map((step, i) => ({ step, value: i % 17 })),
      index: "step",
      series: [{ key: "value", label: "Value" }],
      height: 240,
      locale: "en-US",
    });
    await settle();
    expect(ticksAlong(plot, "x")).toBe(60);
    chart.destroy();
  });

  it("stacked rows that all have room keep every name, however many", async () => {
    const plot = stage();
    const rows = 300;
    const chart = mountChart(plot, {
      kind: "bar",
      orientation: "horizontal",
      data: names("Store")
        .slice(0, rows)
        .map((store, i) => ({ store, value: i % 17 })),
      index: "store",
      series: [{ key: "value", label: "Value" }],
      // 30px a row is room for a line of the default 14px labels.
      height: rows * 30 + 48,
      locale: "en-US",
    });
    await settle();
    expect(ticksAlong(plot, "y")).toBe(rows);
    chart.destroy();
  });
});
