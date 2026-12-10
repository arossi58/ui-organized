// @vitest-environment jsdom
/**
 * The layouts bar and area charts share a row or the plot by, and the labels
 * a bar chart names its values with, in jsdom.
 *
 * jsdom lays nothing out, but Unovis' scales still run on the plot's width,
 * so where a mark or a label sits on the value axis can be read off the
 * axis' own ticks. How the result reads is the browser check's (CHARTS.md).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Area } from "@unovis/ts/components/area";
import { Plotline } from "@unovis/ts/components/plotline";
import { StackedBar } from "@unovis/ts/components/stacked-bar";

import { VALUE_LABEL_CLASS } from "../custom/bar-labels.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import type { XYChartSpec } from "./xy.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DATA = [
  { month: "Jan", a: 12, b: 3, c: 5 },
  { month: "Feb", a: 15, b: 2, c: 3 },
  { month: "Mar", a: 11, b: -30, c: 4 },
];
const SERIES = [
  { key: "a", label: "A" },
  { key: "b", label: "B" },
  { key: "c", label: "C" },
];
const BAR: XYChartSpec = {
  kind: "bar",
  data: DATA.slice(0, 2),
  index: "month",
  series: SERIES.slice(0, 2),
  height: 200,
  locale: "en-US",
};

/** The frame's stage, as an adapter renders it, `width` wide. */
function stage(width = 480) {
  const figure = document.body.appendChild(document.createElement("figure"));
  const root = figure.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const plot = root.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  // jsdom lays nothing out; Unovis sizes the plot from this.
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
const labels = (plot: HTMLElement) => [
  ...plot.querySelectorAll<SVGTextElement>(`text.${VALUE_LABEL_CLASS}`),
];
/**
 * The value axis' labelled ticks: each one's text, and where it sits. The
 * grid's ticks have no text. Unovis sets every tick half a pixel down, so its
 * line falls on a pixel.
 */
const valueTicks = (plot: HTMLElement) =>
  [...plot.querySelectorAll<SVGGElement>("g.tick")]
    .map((tick) => ({
      text: tick.querySelector("text")?.textContent ?? "",
      at: tick.getAttribute("transform") ?? "",
    }))
    .filter((t) => t.text && /^translate\(0,/.test(t.at))
    .map((t) => ({ text: t.text, y: Number(/,(-?[\d.]+)\)/.exec(t.at)![1]) - 0.5 }));
/** The value axis' scale, read off its first and last ticks, which are numbers. */
function scaleOf(plot: HTMLElement) {
  const ticks = valueTicks(plot);
  const [first, last] = [ticks[0]!, ticks[ticks.length - 1]!];
  const v0 = Number(first.text.replace(/[^\d.-]/g, ""));
  const v1 = Number(last.text.replace(/[^\d.-]/g, ""));
  return (v: number) => first.y + ((v - v0) / (v1 - v0)) * (last.y - first.y);
}
/** Where each stacked bar of the first row starts and ends, bottom first, as Unovis stacked it. */
const firstRowStack = (plot: HTMLElement) =>
  [...plot.querySelector(`.${StackedBar.selectors.barGroup}`)!.querySelectorAll("path")].map(
    (p) => (p as unknown as { __data__: { stacked: [number, number] } }).__data__.stacked,
  );
/** The fill each stacked bar of the first row was drawn in, bottom first. */
const firstRowFills = (plot: HTMLElement) =>
  [...plot.querySelector(`.${StackedBar.selectors.barGroup}`)!.querySelectorAll("path")].map(
    (p) => p.style.fill,
  );

describe("value labels", () => {
  it("names each grouped bar's value just past its end, beside its own bar", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...BAR, valueLabels: true });
    await settle();
    const all = labels(plot);
    expect(all.map((t) => t.textContent)).toEqual(["12", "3", "15", "2"]);
    const y = scaleOf(plot);
    // 4px (the theme's first space) above the bar's end.
    expect(Number(all[0]!.getAttribute("y"))).toBeCloseTo(y(12) - 4, 1);
    expect(Number(all[2]!.getAttribute("y"))).toBeCloseTo(y(15) - 4, 1);
    // A row's two labels sit either side of its centre, each over its bar.
    const [x0, x1] = [all[0]!, all[1]!].map((t) => Number(t.getAttribute("x")));
    expect(x1! - x0!).toBeGreaterThan(0);
    expect(all.map((t) => t.getAttribute("unovis-series-key"))).toEqual([
      "key:a",
      "key:b",
      "key:a",
      "key:b",
    ]);
    chart.destroy();
  });

  it("names a stack's total at the end of the side it lies on", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, {
      ...BAR,
      data: DATA,
      layout: "stacked",
      valueLabels: true,
    });
    await settle();
    const all = labels(plot);
    expect(all.map((t) => t.textContent)).toEqual(["15", "17", "-19"]);
    const y = scaleOf(plot);
    expect(Number(all[0]!.getAttribute("y"))).toBeCloseTo(y(15) - 4, 1);
    // March's total is below zero: its label hangs under the negative stack.
    expect(Number(all[2]!.getAttribute("y"))).toBeCloseTo(y(-30) + 4, 1);
    expect(all[2]!.getAttribute("dominant-baseline")).toBe("hanging");
    expect(all[0]!.hasAttribute("unovis-series-key")).toBe(false);
    chart.destroy();
  });

  it("leaves out a label that would overlap one drawn before it", async () => {
    const { plot } = stage(160);
    const data = Array.from({ length: 8 }, (_, i) => ({ month: `M${i}`, a: 1_000_000 + i }));
    const chart = mountChart(plot, {
      ...BAR,
      data,
      series: SERIES.slice(0, 1),
      valueLabels: true,
    });
    await settle();
    const shown = labels(plot).length;
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(data.length);
    chart.destroy();
  });

  it("draws none unless asked, and none on expanded or diverging bars", async () => {
    for (const spec of [
      BAR,
      { ...BAR, layout: "expanded", valueLabels: true },
      { ...BAR, layout: "diverging", valueLabels: true },
    ] satisfies XYChartSpec[]) {
      const { plot } = stage();
      const chart = mountChart(plot, spec);
      await settle();
      expect(labels(plot)).toHaveLength(0);
      chart.destroy();
    }
  });

  it("follows the data on update, and goes when turned off", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...BAR, valueLabels: true });
    await settle();
    chart.update({ ...BAR, data: [{ month: "Jan", a: 7, b: 1 }], valueLabels: true });
    await settle();
    expect(labels(plot).map((t) => t.textContent)).toEqual(["7", "1"]);
    chart.update({ ...BAR, valueLabels: false });
    await settle();
    expect(labels(plot)).toHaveLength(0);
    chart.destroy();
  });
});

describe("bar layouts", () => {
  it("expands each row to 100%, writes the axis in percent, and reads out each value with its share", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, {
      ...BAR,
      data: [{ month: "Jan", a: 30, b: 10 }],
      layout: "expanded",
    });
    await settle();
    expect(valueTicks(plot).map((t) => t.text)).toEqual(["0%", "20%", "40%", "60%", "80%", "100%"]);
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. A: 30 (75%), B: 10 (25%)");
    chart.destroy();
  });

  it("puts the first half of a diverging stack below zero, the middle series across it", async () => {
    const { plot, live, press } = stage();
    const five = ["sd", "d", "n", "a", "sa"].map((key) => ({ key, label: key.toUpperCase() }));
    const row = { q: "Setup", sd: 10, d: 10, n: 10, a: 10, sa: 10 };
    const spec: XYChartSpec = {
      ...BAR,
      data: [row],
      index: "q",
      series: five,
      layout: "diverging",
    };
    const chart = mountChart(plot, spec);
    await settle();
    // Two series and half of the third below zero, the rest above.
    expect(firstRowStack(plot)).toEqual([
      [-25, -15],
      [-15, -5],
      [-5, 5],
      [5, 15],
      [15, 25],
    ]);
    // On an axis even either side, counted away from zero.
    expect(valueTicks(plot).map((t) => t.text)).toEqual(["30", "20", "10", "0", "10", "20", "30"]);
    // Coloured from the diverging scale, by place: its ends and its grey middle.
    expect(firstRowFills(plot).map((f) => /--color-chart-div-(\d)/.exec(f)?.[1])).toEqual([
      "1",
      "3",
      "5",
      "7",
      "9",
    ]);
    press("ArrowRight");
    expect(live.textContent).toBe("Setup. SD: 10, D: 10, N: 10, A: 10, SA: 10");

    // Hiding a series keeps the rest their colours, and their side of zero.
    chart.update({ ...spec, hidden: ["sd"] });
    await settle();
    expect(firstRowStack(plot)).toEqual([
      [-15, -5],
      [-5, 5],
      [5, 15],
      [15, 25],
    ]);
    // 15 below and 25 above: the axis stays even either side of zero.
    expect(valueTicks(plot).map((t) => t.text)).toEqual(["30", "20", "10", "0", "10", "20", "30"]);
    expect(firstRowFills(plot).map((f) => /--color-chart-div-(\d)/.exec(f)?.[1])).toEqual([
      "3",
      "5",
      "7",
      "9",
    ]);
    const zero = plot.querySelectorAll(`.${Plotline.selectors.plotline}`);
    expect(zero.length).toBeGreaterThan(0);
    chart.destroy();
  });

  it("reads a stacked bar's own row when the pointer is on it", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, {
      ...BAR,
      layout: "stacked",
      valueFormat: { style: "decimal" },
    });
    await settle();
    const bar = plot.querySelectorAll(`.${StackedBar.selectors.bar}`)[2]!;
    bar.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, composed: true }));
    const readout = plot.querySelector(".chart-readout");
    expect(readout?.querySelector(".chart-readout__title")?.textContent).toBe("Feb");
    expect(readout?.textContent).toContain("15");
    chart.destroy();
  });
});

describe("area layouts", () => {
  const AREA: XYChartSpec = {
    kind: "area",
    data: DATA.map((d) => ({ ...d, b: Math.abs(d.b) })),
    index: "month",
    series: SERIES,
    height: 200,
    locale: "en-US",
  };

  it("stacks solid bands in one component, and reads each series where it is", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, { ...AREA, layout: "stacked" });
    await settle();
    const components = plot.querySelectorAll('[class*="-area-component"]');
    expect(components).toHaveLength(1);
    expect(components[0]!.classList.contains("chart__solid-area")).toBe(true);
    expect(components[0]!.querySelectorAll(`.${Area.selectors.area}`)).toHaveLength(3);
    // No lines over the bands.
    expect(plot.querySelectorAll('[class*="-line-component"]')).toHaveLength(0);
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. A: 12, B: 3, C: 5");
    // The axis reaches the tallest stack: 15 + 30... in March, 11 + 30 + 4.
    expect(valueTicks(plot).at(-1)!.text).toBe("50");
    chart.destroy();
  });

  it("expands each row to 100% and reads out each value with its share", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, { ...AREA, layout: "expanded" });
    await settle();
    expect(valueTicks(plot).at(-1)!.text).toBe("100%");
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. A: 12 (60%), B: 3 (15%), C: 5 (25%)");
    chart.destroy();
  });

  it("draws a stream about a moving baseline, with no value axis and no zero line", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, { ...AREA, layout: "stream" });
    await settle();
    expect(valueTicks(plot)).toHaveLength(0);
    expect(plot.querySelectorAll(`.${Area.selectors.area}`)).toHaveLength(3);
    const zero = [...plot.querySelectorAll<SVGLineElement>(`.${Plotline.selectors.plotline}`)];
    expect(zero.every((l) => (l.parentNode as SVGGElement).style.display === "none")).toBe(true);
    press("End");
    expect(live.textContent).toBe("Mar. A: 11, B: 30, C: 4");
    chart.destroy();
  });

  it("keeps overlapping washes, one per series, by default", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, AREA);
    await settle();
    expect(plot.querySelectorAll('[class*="-area-component"]')).toHaveLength(3);
    expect(plot.querySelector(".chart__solid-area")).toBeNull();
    chart.destroy();
  });
});

describe("the value axis", () => {
  it("writes each tick apart where the step is finer than two digits", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, {
      kind: "line",
      data: [
        { month: "Jan", rate: 0.0125 },
        { month: "Feb", rate: 0.0275 },
      ],
      index: "month",
      series: [{ key: "rate", label: "Rate" }],
      height: 200,
      locale: "en-US",
    });
    await settle();
    const texts = valueTicks(plot).map((t) => t.text);
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts).toContain("0.015");
    chart.destroy();
  });
});
