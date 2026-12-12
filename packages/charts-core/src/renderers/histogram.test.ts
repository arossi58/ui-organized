// @vitest-environment jsdom
/**
 * The histogram chart, in jsdom: bars that touch with the surface gap between
 * them, groups stacked in a bin, density curves and an ECDF's steps, and the
 * keyboard's steps through the bins.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each bar's place is read off its path. Which row the pointer reads needs
 * real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { HistogramMarks } from "../custom/histogram.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { histogramLayout, histogramRenderer, type HistogramChartSpec } from "./histogram.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** Order values in two channels, binned 10 wide from 0 to 60. */
const ORDERS = [
  { value: 5, channel: "Web" },
  { value: 12, channel: "Web" },
  { value: 14, channel: "Store" },
  { value: 18, channel: "Web" },
  { value: 23, channel: "Store" },
  { value: 25, channel: "Web" },
  { value: 27, channel: "Store" },
  { value: 31, channel: "Web" },
  { value: 33, channel: "Store" },
  { value: 38, channel: "Web" },
  { value: 44, channel: "Store" },
  { value: 52, channel: "Web" },
];

const HISTOGRAM: HistogramChartSpec = {
  kind: "histogram",
  data: ORDERS,
  value: "value",
  bins: { width: 10 },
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

const S = HistogramMarks.selectors;
const bins = (el: HTMLElement) => [...el.querySelectorAll(`.${S.bin}`)];
/** A bar segment's box, from its path: `M l,b V… A r,r,0,0,1,…,t H… A r,r,0,0,1,r,… V b Z`. */
const box = (path: Element) => {
  const d = path.getAttribute("d") ?? "";
  const n = "(-?[\\d.]+)";
  const match = new RegExp(
    `^M${n},${n}V${n}A${n},${n},0,0,1,${n},${n}H${n}A${n},${n},0,0,1,${n},${n}V${n}Z$`,
  ).exec(d);
  if (!match) throw new Error(`not a bar: ${d}`);
  const v = match.slice(1).map(Number);
  return {
    key: path.getAttribute("unovis-series-key"),
    fill: path.getAttribute("fill"),
    left: v[0]!,
    bottom: v[1]!,
    top: v[6]!,
    right: v[10]!,
  };
};
/** Each bin's segments, bottom up. */
const segments = (el: HTMLElement) =>
  bins(el).map((g) => [...g.querySelectorAll(`.${S.bar}`)].map(box));

describe("histogram chart", () => {
  it("draws a bar per bin, touching its neighbours but for the 2px gap", async () => {
    const { box: plot } = stage();
    const chart = mountChart(plot, HISTOGRAM, histogramRenderer);
    await settle();
    const drawn = segments(plot).map((s) => s[0]!);
    expect(drawn).toHaveLength(6);
    expect(new Set(drawn.map((b) => b.fill))).toEqual(new Set(["var(--color-chart-1)"]));
    for (let i = 1; i < drawn.length; i++) {
      expect(drawn[i]!.left - drawn[i - 1]!.right).toBeCloseTo(2, 1);
      expect(drawn[i]!.right - drawn[i]!.left).toBeCloseTo(drawn[0]!.right - drawn[0]!.left, 1);
    }
    // Each bar's height in proportion to its count: 1, 3, 3, 3, 1, 1.
    const height = (b: (typeof drawn)[number]) => b.bottom - b.top;
    expect(height(drawn[1]!) / height(drawn[0]!)).toBeCloseTo(3, 1);
    chart.destroy();
  });

  it("stacks a bin's groups, first-seen at the bottom, with the gap between", async () => {
    const { box: plot } = stage();
    const chart = mountChart(plot, { ...HISTOGRAM, group: "channel" }, histogramRenderer);
    await settle();
    const drawn = segments(plot);
    // 10–20 holds two Web orders and one Store.
    const [web, store] = drawn[1]!;
    expect(web!.key).toBe("key:Web");
    expect(store!.key).toBe("key:Store");
    expect(web!.fill).toBe("var(--color-chart-1)");
    expect(store!.fill).toBe("var(--color-chart-2)");
    expect(web!.top - store!.bottom).toBeCloseTo(2, 1);
    // A bin with one group's values only has one segment.
    expect(drawn[0]!.map((s) => s.key)).toEqual(["key:Web"]);
    // Hiding a group leaves every bin where it was.
    chart.update({ ...HISTOGRAM, group: "channel", hidden: ["Web"] });
    await settle();
    const after = segments(plot);
    expect(after).toHaveLength(6);
    expect(after[0]).toHaveLength(0);
    expect(after[1]!.map((s) => s.key)).toEqual(["key:Store"]);
    expect(after[1]![0]!.left).toBeCloseTo(web!.left, 1);
    chart.destroy();
  });

  it("steps through the bins with each one's span and counts", async () => {
    const { box: plot, live, press } = stage();
    const chart = mountChart(plot, { ...HISTOGRAM, group: "channel" }, histogramRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("0–10. Web: 1, Store: 0");
    press("ArrowRight");
    expect(live.textContent).toBe("10–20. Web: 2, Store: 1");
    expect(bins(plot)[1]!.classList.contains("chart__mark--active")).toBe(true);
    press("End");
    expect(live.textContent).toBe("50–60. Web: 1, Store: 0");
    chart.destroy();
  });

  it("draws a filled density and its line per group, all lines over all fills", async () => {
    const { box: plot, live, press } = stage();
    const chart = mountChart(
      plot,
      { ...HISTOGRAM, variant: "density", group: "channel" },
      histogramRenderer,
    );
    await settle();
    const areas = plot.querySelectorAll(`.${S.area}`);
    const lines = plot.querySelectorAll(`.${S.line}`);
    expect(areas).toHaveLength(2);
    expect(lines).toHaveLength(2);
    expect(areas[0]!.getAttribute("fill")).toBe("var(--color-chart-1)");
    expect(lines[1]!.getAttribute("stroke")).toBe("var(--color-chart-2)");
    expect(plot.querySelectorAll(`.${S.bar}`)).toHaveLength(0);
    // The fills' layer comes first, so it is drawn under the lines'.
    const layers = [...plot.querySelectorAll(`.${S.areas}, .${S.lines}`)];
    expect(layers.map((l) => l.getAttribute("class"))).toEqual([S.areas, S.lines]);
    press("Home");
    expect(live.textContent).toMatch(/^5\. Web: 0\.\d+, Store: 0\.\d+$/);
    // A hairline at the row and a dot on each curve.
    expect(plot.querySelectorAll(`.${S.hairline}`)).toHaveLength(1);
    expect(plot.querySelectorAll(`.${S.dot}`)).toHaveLength(2);
    press("Escape");
    expect(plot.querySelectorAll(`.${S.marker}`)).toHaveLength(0);
    chart.destroy();
  });

  it("draws an ECDF as steps from 0 to 100% across the bins", async () => {
    const { box: plot, live, press } = stage();
    const chart = mountChart(plot, { ...HISTOGRAM, variant: "ecdf" }, histogramRenderer);
    await settle();
    const lines = plot.querySelectorAll(`.${S.line}`);
    expect(lines).toHaveLength(1);
    expect(plot.querySelectorAll(`.${S.area}`)).toHaveLength(0);
    // A step for each of the twelve values: a horizontal and a vertical move.
    const d = lines[0]!.getAttribute("d") ?? "";
    expect((d.match(/[HV]|L/g) ?? []).length).toBeGreaterThanOrEqual(24);
    press("Home");
    expect(live.textContent).toBe("10. Share at or below: 8.3%");
    press("End");
    expect(live.textContent).toBe("60. Share at or below: 100%");
    chart.destroy();
  });

  it("shares bins across groups, and reaches the density's tails in whole bins", () => {
    const layout = histogramLayout(ORDERS, "value", "channel", { width: 10 }, undefined);
    expect(layout.bins.map((b) => b.x0)).toEqual([0, 10, 20, 30, 40, 50]);
    expect(layout.groups.map((g) => g.key)).toEqual(["Web", "Store"]);
    expect(layout.groups[0]!.counts).toEqual([1, 2, 1, 2, 0, 1]);
    expect(layout.groups[1]!.counts).toEqual([0, 1, 2, 1, 1, 0]);
    // Order values are never below 0, so the curve gets no tail there.
    const [start, stop] = layout.densityDomain;
    expect(start).toBe(0);
    expect(stop % 10).toBe(0);
    expect(stop).toBeGreaterThan(60);
    // Values either side of 0 get a tail at each end.
    const shifted = ORDERS.map((o) => ({ ...o, value: o.value - 30 }));
    const [below, above] = histogramLayout(
      shifted,
      "value",
      undefined,
      { width: 10 },
      undefined,
    ).densityDomain;
    expect(Math.abs(below % 10)).toBe(0);
    expect(below).toBeLessThan(-30);
    expect(above).toBeGreaterThan(30);
    // A quarter-bin apart.
    expect(layout.grid[1]! - layout.grid[0]!).toBeCloseTo(2.5, 9);
    // Memoised: the same data and options give the same layout.
    expect(histogramLayout(ORDERS, "value", "channel", { width: 10 }, undefined)).toBe(layout);
  });
});
