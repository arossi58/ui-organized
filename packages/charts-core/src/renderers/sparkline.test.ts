// @vitest-environment jsdom
/**
 * The bar sparkline, in jsdom: a column per value, grown from zero.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's
 * size, so where each column's top sits can be read off its path.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { GroupedBar } from "@unovis/ts/components/grouped-bar";

import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import type { SparklineSpec } from "./sparkline.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const SPARK: SparklineSpec = {
  kind: "sparkline",
  data: [{ orders: 10 }, { orders: 12 }, { orders: 11 }, { orders: 6 }],
  value: "orders",
  height: 32,
  variant: "bar",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

function plot(width = 240) {
  const el = document.body.appendChild(document.createElement("div"));
  el.className = "sparkline__plot";
  Object.defineProperty(el, "clientWidth", { configurable: true, value: width });
  return el;
}

const bars = (el: HTMLElement) => [...el.querySelectorAll(`path.${GroupedBar.selectors.bar}`)];
/** Each column's top, in the plot's own px, from its path's start. */
const tops = (el: HTMLElement) =>
  bars(el).map((b) => Number(/^M[-\d.]+,([-\d.]+)/.exec(b.getAttribute("d")!)![1]));
/** Each column's centre: Unovis translates each bar's group to its place. */
const centres = (el: HTMLElement) =>
  bars(el).map((b) =>
    Number(/translate\(([-\d.]+)/.exec(b.parentElement!.getAttribute("transform")!)![1]),
  );

describe("bar sparkline", () => {
  it("draws a column per value in its slot, with no line and no axes", async () => {
    const el = plot();
    const chart = mountChart(el, { ...SPARK, color: 3 });
    await settle();
    expect(bars(el)).toHaveLength(4);
    for (const bar of bars(el)) {
      expect((bar as SVGElement).style.fill || bar.getAttribute("fill")).toBe(
        "var(--color-chart-3)",
      );
    }
    expect(el.querySelector('path[class*="-linePath"]')).toBeNull();
    expect(el.querySelector('[class*="-axis"]')).toBeNull();
    chart.destroy();
  });

  it("grows every column from zero, so the smallest value is a short column, not none", async () => {
    const el = plot();
    const chart = mountChart(el, SPARK);
    await settle();
    // 32px less 2px each side: 28px of value. 12 reaches the top; a line's
    // scale would put 6, the least, on the floor.
    const [ten, twelve, , six] = tops(el);
    expect(twelve).toBeCloseTo(0, 0);
    expect(ten).toBeCloseTo(28 - (28 * 10) / 12, 0);
    expect(six).toBeCloseTo(14, 0);
    chart.destroy();
  });

  it("caps each column at a bar's width and leaves a gap between them, edge to edge", async () => {
    const el = plot();
    const chart = mountChart(el, SPARK);
    await settle();
    // A column's width: its top's straight run plus a corner each side.
    const width = (b: Element) => {
      const [, run, r] = /^M[-\d.]+,[-\d.]+h([-\d.]+)a([-\d.]+)/.exec(b.getAttribute("d")!)!;
      return Number(run) + 2 * Number(r);
    };
    for (const bar of bars(el)) expect(width(bar)).toBe(24);
    const at = centres(el);
    expect(at[1]! - at[0]!).toBeGreaterThan(24);
    // The first column starts on the plot's left edge and the last ends on its
    // right: 240px less 2px each side.
    expect(at[0]! - 12).toBeCloseTo(0, 0);
    expect(at[3]! + 12).toBeCloseTo(236, 0);
    chart.destroy();
  });

  it("draws a brand column through the brand custom property", async () => {
    const el = plot();
    const chart = mountChart(el, { ...SPARK, color: "brand" });
    await settle();
    const fill = (b: Element) => (b as SVGElement).style.fill || b.getAttribute("fill");
    expect(bars(el).map(fill)).toEqual(Array(4).fill("var(--chart-brand-color)"));
    chart.destroy();
  });

  it("swaps a line for columns by remounting, leaving one drawing", async () => {
    const el = plot();
    const chart = mountChart(el, { ...SPARK, variant: "line" });
    await settle();
    expect(el.querySelectorAll('path[class*="-linePath"]')).toHaveLength(1);
    chart.update(SPARK);
    await settle();
    expect(el.querySelector('path[class*="-linePath"]')).toBeNull();
    expect(bars(el)).toHaveLength(4);
    expect(el.querySelectorAll("svg")).toHaveLength(1);
    chart.destroy();
  });
});
