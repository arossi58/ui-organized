// @vitest-environment jsdom
/**
 * The waterfall chart, in jsdom: a bar per step from where the running total
 * stood to where the step leaves it, the lines between them, the labels past
 * their ends, and the keyboard's steps through them.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each bar's place is read off its attributes. Which step the pointer reads
 * needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Axis } from "@unovis/ts/components/axis";
import { Plotline } from "@unovis/ts/components/plotline";

import { WaterfallSteps } from "../custom/waterfall.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { waterfallRenderer, type WaterfallChartSpec } from "./waterfall.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** An income statement: revenue, then what it costs, with two subtotals. */
const STATEMENT = [
  { line: "Revenue", amount: 520 },
  { line: "Cost of goods", amount: -210 },
  { line: "Gross profit", subtotal: true },
  { line: "Marketing", amount: -90 },
  { line: "Other income", amount: 30 },
  { line: "Operating profit", subtotal: true },
];

const WATERFALL: WaterfallChartSpec = {
  kind: "waterfall",
  data: STATEMENT,
  index: "line",
  value: "amount",
  total: "subtotal",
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

const S = WaterfallSteps.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const steps = (el: HTMLElement) => [...el.querySelectorAll(`.${S.step}`)];
/** Each step's bar: its kind, fill and rect. */
const bars = (el: HTMLElement) =>
  steps(el).map((g) => {
    const r = g.querySelector(`.${S.bar}`)!;
    return {
      kind: g.getAttribute("unovis-series-key"),
      fill: r.getAttribute("fill"),
      x: num(r, "x"),
      y: num(r, "y"),
      width: num(r, "width"),
      height: num(r, "height"),
    };
  });
const labels = (el: HTMLElement) =>
  [...el.querySelectorAll(".chart__value-label")].map((t) => ({
    text: t.textContent,
    x: num(t, "x"),
    y: num(t, "y"),
    anchor: t.getAttribute("text-anchor"),
    baseline: t.getAttribute("dominant-baseline"),
  }));
const connectors = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.connector}`)].map((l) => ({
    x1: num(l, "x1"),
    y1: num(l, "y1"),
    x2: num(l, "x2"),
    y2: num(l, "y2"),
  }));
const tickText = (el: HTMLElement, axis: number) =>
  [...el.querySelectorAll(`.${Axis.selectors.axis}`)[axis]!.querySelectorAll("g.tick text")].map(
    (t) => t.textContent,
  );
const zeroLines = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${Plotline.selectors.plotline}`)].filter(
    (line) => (line.parentElement as SVGGElement | null)?.style.display !== "none",
  );

describe("waterfall chart", () => {
  it("floats each change from where the last ended, and stands each total on 0", async () => {
    const { box } = stage();
    const chart = mountChart(box, WATERFALL, waterfallRenderer);
    await settle();
    const drawn = bars(box);
    expect(drawn.map((b) => b.kind)).toEqual([
      "key:increase",
      "key:decrease",
      "key:total",
      "key:decrease",
      "key:increase",
      "key:total",
    ]);
    expect(drawn.map((b) => b.fill)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-other)",
      "var(--color-chart-2)",
      "var(--color-chart-1)",
      "var(--color-chart-other)",
    ]);
    const [revenue, costs, gross, marketing] = drawn;
    const bottom = (b: (typeof drawn)[number]) => b.y + b.height;
    // Revenue and the gross profit stand on the same baseline, 0.
    expect(bottom(revenue!)).toBeCloseTo(bottom(gross!), 1);
    // The costs hang from revenue's top down to the gross profit's.
    expect(costs!.y).toBeCloseTo(revenue!.y, 1);
    expect(bottom(costs!)).toBeCloseTo(gross!.y, 1);
    // Marketing starts where the gross profit ends.
    expect(marketing!.y).toBeCloseTo(gross!.y, 1);
    // Steps across the plot in the data's order, all one width.
    const xs = drawn.map((b) => b.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(drawn.map((b) => b.width)).size).toBe(1);
    // The value axis starts at 0, where the first bar does.
    expect(tickText(box, 1)[0]).toBe("0");
    chart.destroy();
  });

  it("joins each bar's end to the next bar, at the running total between them", async () => {
    const { box } = stage();
    const chart = mountChart(box, WATERFALL, waterfallRenderer);
    await settle();
    const drawn = bars(box);
    const lines = connectors(box);
    expect(lines).toHaveLength(5);
    // From revenue's right edge to the costs' left edge, level with its top.
    expect(lines[0]!.x1).toBeCloseTo(drawn[0]!.x + drawn[0]!.width, 1);
    expect(lines[0]!.x2).toBeCloseTo(drawn[1]!.x, 1);
    expect(lines[0]!.y1).toBeCloseTo(drawn[0]!.y, 1);
    expect(lines[0]!.y2).toBe(lines[0]!.y1);
    // From the costs' foot to the gross profit's top.
    expect(lines[1]!.y1).toBeCloseTo(drawn[2]!.y, 1);
    chart.destroy();
  });

  it("writes each change with its sign past the end it moved to, and a total as it is", async () => {
    const { box } = stage();
    const chart = mountChart(box, WATERFALL, waterfallRenderer);
    await settle();
    const drawn = bars(box);
    const written = labels(box);
    expect(written.map((l) => l.text)).toEqual(["+520", "-210", "310", "-90", "+30", "250"]);
    // A rise's label sits over its bar; a fall's under it, hanging.
    expect(written[0]!.y).toBeLessThan(drawn[0]!.y);
    expect(written[0]!.baseline).toBe("auto");
    expect(written[1]!.y).toBeGreaterThan(drawn[1]!.y + drawn[1]!.height);
    expect(written[1]!.baseline).toBe("hanging");
    expect(written.every((l) => l.anchor === "middle")).toBe(true);
    chart.update({ ...WATERFALL, valueLabels: false });
    await settle();
    expect(labels(box)).toHaveLength(0);
    chart.destroy();
  });

  it("leaves out a label that would overlap its neighbour's", async () => {
    const { box } = stage(90);
    const chart = mountChart(
      box,
      { ...WATERFALL, valueFormat: { style: "currency", currency: "USD" } },
      waterfallRenderer,
    );
    await settle();
    const written = labels(box);
    expect(bars(box)).toHaveLength(6);
    expect(written.length).toBeGreaterThan(0);
    expect(written.length).toBeLessThan(6);
    chart.destroy();
  });

  it("runs steps down and values across when horizontal", async () => {
    const { box } = stage();
    const chart = mountChart(
      box,
      { ...WATERFALL, orientation: "horizontal" },
      waterfallRenderer,
    );
    await settle();
    const drawn = bars(box);
    const ys = drawn.map((b) => b.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    // The costs run back left from revenue's end.
    expect(drawn[1]!.x + drawn[1]!.width).toBeCloseTo(drawn[0]!.x + drawn[0]!.width, 1);
    const written = labels(box);
    expect(written[0]!.anchor).toBe("start");
    expect(written[1]!.anchor).toBe("end");
    expect(written[1]!.x).toBeLessThan(drawn[1]!.x);
    chart.destroy();
  });

  it("draws the zero line when the running total goes below 0", async () => {
    const { box } = stage();
    const data = [
      { line: "Opening", amount: 100, subtotal: true },
      { line: "Refunds", amount: -160 },
      { line: "Closing", subtotal: true },
    ];
    const chart = mountChart(box, { ...WATERFALL, data }, waterfallRenderer);
    await settle();
    expect(zeroLines(box)).toHaveLength(1);
    // The closing balance hangs below 0, its label under it.
    const closing = bars(box)[2]!;
    const written = labels(box);
    expect(written.map((l) => l.text)).toEqual(["100", "-160", "-60"]);
    expect(written[2]!.y).toBeGreaterThan(closing.y + closing.height);
    chart.destroy();
  });

  it("draws the zero line as the baseline when a label hangs past 0", async () => {
    const { box } = stage();
    // Refunds take the balance to 0, so their label hangs below the axis' end.
    const data = [
      { line: "Opening", amount: 100, subtotal: true },
      { line: "Refunds", amount: -100 },
      { line: "Closing", subtotal: true },
    ];
    const chart = mountChart(box, { ...WATERFALL, data }, waterfallRenderer);
    await settle();
    expect(zeroLines(box)).toHaveLength(1);
    chart.update(WATERFALL);
    await settle();
    // Nothing hangs near 0 in the statement: the axis line is the baseline.
    expect(zeroLines(box)).toHaveLength(0);
    chart.destroy();
  });

  it("hides a kind's bars but keeps the steps in place, and steps through what is shown", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, WATERFALL, waterfallRenderer);
    await settle();
    const before = bars(box);
    chart.update({ ...WATERFALL, hidden: ["total"] });
    await settle();
    const after = bars(box);
    expect(after.map((b) => b.kind)).toEqual([
      "key:increase",
      "key:decrease",
      "key:decrease",
      "key:increase",
    ]);
    // Nothing moves: the same places, and every connector still drawn.
    expect(after[2]!.x).toBe(before[3]!.x);
    expect(connectors(box)).toHaveLength(5);
    press("Home");
    expect(live.textContent).toBe("Revenue. Increase: +520, Total: 520");
    press("ArrowRight");
    expect(live.textContent).toBe("Cost of goods. Decrease: -210, Total: 310");
    expect(steps(box)[1]!.classList.contains("chart__mark--active")).toBe(true);
    press("End");
    expect(live.textContent).toBe("Other income. Increase: +30, Total: 250");
    chart.destroy();
  });

  it("names a total by itself, in the kinds' own words", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(
      box,
      { ...WATERFALL, labels: { increase: "Gain", decrease: "Loss", total: "Balance" } },
      waterfallRenderer,
    );
    await settle();
    press("End");
    expect(live.textContent).toBe("Operating profit. Balance: 250");
    press("ArrowLeft");
    expect(live.textContent).toBe("Other income. Gain: +30, Balance: 250");
    chart.destroy();
  });

  it("sets back every other kind for the legend entry picked", async () => {
    const { box } = stage();
    const figure = document.createElement("figure");
    box.parentElement!.before(figure);
    figure.append(box.parentElement!);
    const legend = figure.appendChild(document.createElement("button"));
    legend.className = "chart__legend-item";
    legend.dataset.series = "decrease";
    const chart = mountChart(box, WATERFALL, waterfallRenderer);
    await settle();
    legend.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    const muted = steps(box).map((g) => g.classList.contains("chart__mark--muted"));
    expect(muted).toEqual([true, false, true, false, true, true]);
    box.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(0);
    chart.destroy();
  });
});
