// @vitest-environment jsdom
/**
 * What a line chart draws beside its lines: points, end labels and bands,
 * and the value axis run downwards and the rolling window, in jsdom.
 *
 * jsdom lays nothing out, but Unovis' scales still run on the plot's width,
 * so where a mark sits on the value axis can be read off the axis' own ticks.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { LINE_MARK_CLASS, spreadLabels } from "../custom/line-marks.js";
import { xyChartModel } from "../models/xy.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import type { XYChartSpec } from "./xy.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DATA = [
  { month: "Jan", a: 12, b: 3, lo: 10, hi: 14 },
  { month: "Feb", a: 15, b: null, lo: null, hi: null },
  { month: "Mar", a: 11, b: 4, lo: 8, hi: 20 },
  { month: "Apr", a: 13, b: 5, lo: 9, hi: 16 },
];
const SERIES = [
  { key: "a", label: "Alpha" },
  { key: "b", label: "Beta" },
];
const LINE: XYChartSpec = {
  kind: "line",
  data: DATA,
  index: "month",
  series: SERIES,
  height: 200,
  locale: "en-US",
};
const BAND = { series: "a", lower: "lo", upper: "hi" };

/** The frame's stage, as an adapter renders it, `width` wide. */
function stage(width = 480) {
  const figure = document.body.appendChild(document.createElement("figure"));
  const root = figure.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const plot = root.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  Object.defineProperty(plot, "clientWidth", { configurable: true, value: width });
  const surface = root.appendChild(document.createElement("div"));
  surface.className = "chart__focus";
  surface.tabIndex = 0;
  const live = root.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const press = (key: string) =>
    surface.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  return { plot, live, press };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The value axis' labelled ticks, top to bottom as drawn: text and height. */
const valueTicks = (plot: HTMLElement) =>
  [...plot.querySelectorAll<SVGGElement>("g.tick")]
    .map((tick) => ({
      text: tick.querySelector("text")?.textContent ?? "",
      at: tick.getAttribute("transform") ?? "",
    }))
    .filter((t) => t.text && /^translate\(0,/.test(t.at))
    .map((t) => ({ text: t.text, y: Number(/,(-?[\d.]+)\)/.exec(t.at)![1]) - 0.5 }));
/** The value axis' scale, read off its first and last ticks. */
function scaleOf(plot: HTMLElement) {
  const ticks = valueTicks(plot);
  const [first, last] = [ticks[0]!, ticks[ticks.length - 1]!];
  const v0 = Number(first.text.replace(/[^\d.-]/g, ""));
  const v1 = Number(last.text.replace(/[^\d.-]/g, ""));
  return (v: number) => first.y + ((v - v0) / (v1 - v0)) * (last.y - first.y);
}
/** Each series' points: its key, and each dot's centre. */
const points = (plot: HTMLElement) =>
  [...plot.querySelectorAll<SVGGElement>(`g.${LINE_MARK_CLASS.seriesPoints}`)].map((g) => ({
    key: g.getAttribute("unovis-series-key"),
    dots: [...g.querySelectorAll("circle")].map((c) => ({
      x: Number(c.getAttribute("cx")),
      y: Number(c.getAttribute("cy")),
    })),
  }));
const endLabels = (plot: HTMLElement) =>
  [...plot.querySelectorAll<SVGGElement>(`g.${LINE_MARK_CLASS.endLabel}`)].map((g) => {
    const text = g.querySelector("text")!;
    const dot = g.querySelector("circle")!;
    return {
      key: g.getAttribute("unovis-series-key"),
      name: g.querySelector(`.${LINE_MARK_CLASS.endName}`)?.textContent,
      value: g.querySelector(`.${LINE_MARK_CLASS.endValue}`)?.textContent,
      x: Number(text.getAttribute("x")),
      y: Number(text.getAttribute("y")),
      dot: { x: Number(dot.getAttribute("cx")), y: Number(dot.getAttribute("cy")) },
      dotShown: dot.style.display !== "none",
    };
  });
const bands = (plot: HTMLElement) => [
  ...plot.querySelectorAll<SVGPathElement>(`path.${LINE_MARK_CLASS.band}`),
];

describe("spreadLabels", () => {
  it("leaves labels that are already apart where they are", () => {
    expect(spreadLabels([10, 40, 90], 14, 0, 200)).toEqual([10, 40, 90]);
  });

  it("spreads labels that would overlap around where they want to be, keeping their order", () => {
    // Three at 100: centred on it, a line apart.
    expect(spreadLabels([100, 100, 100], 14, 0, 200)).toEqual([86, 100, 114]);
    // In the order asked, not sorted.
    expect(spreadLabels([104, 96], 14, 0, 200)).toEqual([107, 93]);
  });

  it("gathers runs that meet after spreading, and keeps them inside the range", () => {
    const placed = spreadLabels([50, 50, 64, 64], 14, 0, 200);
    expect(placed).toEqual([36, 50, 64, 78]);
    // Pressed against either end, a run stops there.
    expect(spreadLabels([0, 2], 14, 0, 200)).toEqual([0, 14]);
    expect(spreadLabels([199, 200], 14, 0, 200)).toEqual([186, 200]);
  });
});

describe("points", () => {
  it("marks every value with a dot on its line, and a missing value with none", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...LINE, points: true });
    await settle();
    const all = points(plot);
    expect(all.map((p) => p.key)).toEqual(["key:a", "key:b"]);
    expect(all[0]!.dots).toHaveLength(4);
    // Beta has no February.
    expect(all[1]!.dots).toHaveLength(3);
    const y = scaleOf(plot);
    expect(all[0]!.dots[1]!.y).toBeCloseTo(y(15), 1);
    expect(all[1]!.dots[2]!.y).toBeCloseTo(y(5), 1);
    // Each dot sits at its row: Beta's dots skip February's place.
    expect(all[1]!.dots[1]!.x).toBe(all[0]!.dots[2]!.x);
    chart.destroy();
  });

  it("draws none without `points`, and takes them away when it is turned off", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, LINE);
    await settle();
    expect(points(plot)).toEqual([]);
    chart.update({ ...LINE, points: true });
    await settle();
    expect(points(plot)).toHaveLength(2);
    chart.update(LINE);
    await settle();
    expect(points(plot)).toEqual([]);
    chart.destroy();
  });
});

describe("end labels", () => {
  it("names each series with its last value, beside its last point", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...LINE, endLabels: true });
    await settle();
    const all = endLabels(plot);
    expect(all.map((l) => [l.key, l.name, l.value])).toEqual([
      ["key:a", "Alpha", "13"],
      ["key:b", "Beta", "5"],
    ]);
    const y = scaleOf(plot);
    expect(all[0]!.dot.y).toBeCloseTo(y(13), 1);
    expect(all[0]!.y).toBeCloseTo(y(13), 1);
    // The dot, its 4px radius and a 4px gap, then the text.
    expect(all[0]!.x).toBe(all[0]!.dot.x + 8);
    expect(all[0]!.dotShown).toBe(true);
    chart.destroy();
  });

  it("moves labels apart when their lines end close together", async () => {
    const { plot } = stage();
    const close = DATA.map((d, i) => (i === 3 ? { ...d, a: 5, b: 5.2 } : d));
    const chart = mountChart(plot, { ...LINE, data: close, endLabels: true });
    await settle();
    const [a, b] = endLabels(plot);
    // At the default 12px text, a line is 17px.
    expect(Math.abs(a!.y - b!.y)).toBeGreaterThanOrEqual(17 - 1e-6);
    // Each dot stays on its line.
    const y = scaleOf(plot);
    expect(a!.dot.y).toBeCloseTo(y(5), 1);
    chart.destroy();
  });

  it("makes room for the labels right of the plot, and lets the last point's own dot mark it", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...LINE, points: true });
    await settle();
    const without = points(plot)[0]!.dots[3]!.x;
    const bottom = () => Math.max(...valueTicks(plot).map((t) => t.y));
    const floor = bottom();
    chart.update({ ...LINE, points: true, endLabels: true });
    await settle();
    expect(points(plot)[0]!.dots[3]!.x).toBeLessThan(without - 20);
    expect(endLabels(plot)[0]!.dotShown).toBe(false);
    // Half a line of the default 12px text (9px) below the axis' foot, for a
    // label centred on it, where the dots alone took their radius and a pixel.
    expect(bottom()).toBeCloseTo(floor - 4, 0);
    chart.destroy();
  });

  it("follows the legend: a hidden series takes its label with it", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...LINE, endLabels: true, hidden: ["b"] });
    await settle();
    expect(endLabels(plot).map((l) => l.name)).toEqual(["Alpha"]);
    chart.destroy();
  });
});

describe("yReverse", () => {
  it("runs the value axis downwards, the least at the top", async () => {
    const { plot } = stage();
    const ranks = [
      { month: "Jan", a: 1, b: 3 },
      { month: "Feb", a: 2, b: 1 },
    ];
    const chart = mountChart(plot, {
      ...LINE,
      data: ranks,
      yDomain: [1, 3],
      yReverse: true,
      points: true,
    });
    await settle();
    const ticks = valueTicks(plot);
    const at = (text: string) => ticks.find((t) => t.text === text)!.y;
    expect(at("1")).toBeLessThan(at("3"));
    // January's first place is the highest dot.
    const [a, b] = points(plot);
    expect(a!.dots[0]!.y).toBeLessThan(b!.dots[0]!.y);

    chart.update({ ...LINE, data: ranks, yDomain: [1, 3], points: true });
    await settle();
    const back = valueTicks(plot);
    const again = (text: string) => back.find((t) => t.text === text)!.y;
    expect(again("1")).toBeGreaterThan(again("3"));
    chart.destroy();
  });
});

describe("whole-number values", () => {
  it("ticks ranks on whole numbers only, never between them", async () => {
    const { plot } = stage();
    const ranks = [
      { month: "Jan", a: 1, b: 3, c: 2, d: 4 },
      { month: "Feb", a: 2, b: 1, c: 4, d: 3 },
    ];
    const series = ["a", "b", "c", "d"].map((key) => ({ key, label: key }));
    const chart = mountChart(plot, {
      ...LINE,
      data: ranks,
      series,
      yDomain: [1, 4],
      yReverse: true,
    });
    await settle();
    expect(valueTicks(plot).map((t) => t.text)).toEqual(["1", "2", "3", "4"]);
    // Unfixed, the domain is widened as ever: whole numbers from 0.
    chart.update({ ...LINE, data: ranks, series });
    await settle();
    expect(
      valueTicks(plot)
        .map((t) => Number(t.text))
        .every(Number.isInteger),
    ).toBe(true);
    chart.destroy();
  });

  it("still ticks between whole numbers when a value has a fraction", async () => {
    const { plot } = stage();
    const data = [
      { month: "Jan", a: 1, b: 2.5 },
      { month: "Feb", a: 2, b: 3 },
    ];
    const chart = mountChart(plot, { ...LINE, data, yDomain: [1, 3] });
    await settle();
    expect(valueTicks(plot).map((t) => t.text)).toContain("1.5");
    chart.destroy();
  });
});

describe("window", () => {
  it("draws, reads out and tabulates only the last rows", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, { ...LINE, window: 2, points: true });
    await settle();
    expect(points(plot)[0]!.dots).toHaveLength(2);
    const months = [...plot.querySelectorAll("g.tick text")].map((t) => t.textContent);
    expect(months).toContain("Apr");
    expect(months).not.toContain("Jan");
    press("Home");
    expect(live.textContent).toBe("Mar. Alpha: 11, Beta: 4");
    chart.destroy();

    const model = xyChartModel({ ...LINE, window: 2 }, []);
    expect(model.table.rows.map((r) => r.header)).toEqual(["Mar", "Apr"]);
  });

  it("draws every row without a usable window", async () => {
    for (const window of [undefined, 0, 2.5, 10]) {
      const model = xyChartModel({ ...LINE, window }, []);
      expect(model.table.rows).toHaveLength(4);
    }
  });
});

describe("bands", () => {
  it("draws a series' range as a tint under its line, with a gap where a bound is missing", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...LINE, bands: [BAND] });
    await settle();
    const [band, ...rest] = bands(plot);
    expect(rest).toEqual([]);
    expect(band!.getAttribute("unovis-series-key")).toBe("key:a");
    expect(band!.style.fill).toBe("var(--color-chart-1)");
    // February has no bounds, so January stands alone and March starts again.
    expect(band!.getAttribute("d")!.match(/M/g)).toHaveLength(2);
    // Under the lines.
    const layer = band!.parentElement!;
    expect(layer.previousElementSibling).toBeNull();
    chart.destroy();
  });

  it("stretches the value axis to the band's ends", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...LINE, bands: [BAND] });
    await settle();
    const top = Math.max(...valueTicks(plot).map((t) => Number(t.text)));
    expect(top).toBeGreaterThanOrEqual(20);
    chart.destroy();
  });

  it("reads each range out after its series, where the row has one", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, { ...LINE, bands: [{ ...BAND, label: "80% interval" }] });
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. Alpha: 12, 80% interval: 10–14, Beta: 3");
    press("ArrowRight");
    expect(live.textContent).toBe("Feb. Alpha: 15, Beta: –");
    chart.destroy();
  });

  it("gives each range a column after its series, which leaves with it", () => {
    const model = xyChartModel({ ...LINE, bands: [BAND] }, []);
    expect(model.table.columns.map((c) => c.label)).toEqual(["Alpha", "Alpha range", "Beta"]);
    expect(model.table.rows.map((r) => r.cells[1])).toEqual(["10–14", "–", "8–20", "9–16"]);
    const hidden = xyChartModel({ ...LINE, bands: [BAND] }, ["a"]);
    expect(hidden.table.columns.map((c) => c.label)).toEqual(["Beta"]);
  });

  it("is a line chart's alone", () => {
    const model = xyChartModel({ ...LINE, kind: "area", bands: [BAND] }, []);
    expect(model.table.columns.map((c) => c.label)).toEqual(["Alpha", "Beta"]);
  });
});
