// @vitest-environment jsdom
/**
 * The marimekko, in jsdom: a column per row as wide as its share of the
 * whole, a cell per series as tall as its share of the column, each in its
 * series' colour, the shares written where they fit, and the keyboard's steps
 * through every cell.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each cell's place is read off its attributes. What the pointer reads
 * needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { MARIMEKKO_SELECTORS as S } from "../custom/marimekko.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { marimekkoRenderer, type MarimekkoChartSpec } from "./marimekko.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** Revenue by channel, and by product within each: 100, 60 and 40 of 200. */
const CHANNELS = [
  { channel: "Online", gardens: 60, pods: 30, lights: 10 },
  { channel: "Retail", gardens: 30, pods: 30, lights: 0 },
  { channel: "Partners", gardens: 10, pods: 20, lights: 10 },
];
const SERIES = [
  { key: "gardens", label: "Gardens" },
  { key: "pods", label: "Seed pods" },
  { key: "lights", label: "Lighting" },
];

const MARIMEKKO: MarimekkoChartSpec = {
  kind: "marimekko",
  data: CHANNELS,
  index: "channel",
  series: SERIES,
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it: a legend, and a plot box `width` px wide. */
function stage(width = 480) {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  for (const s of SERIES) {
    const button = legend.appendChild(document.createElement("button"));
    button.className = "chart__legend-item";
    button.dataset.series = s.key;
  }
  const root = figure.appendChild(document.createElement("div"));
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
  const hover = (key: string | null) =>
    (key === null ? root : figure.querySelector(`[data-series="${key}"]`)!).dispatchEvent(
      new Event("pointerover", { bubbles: true }),
    );
  return { box, live, press, hover };
}

const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
/** Each cell: its key, series, fill and rect. */
const cells = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.segment}`)].map((g) => {
    const r = g.querySelector(`.${S.cell}`)!;
    return {
      key: (g as Element & { __data__: { key: string } }).__data__.key,
      series: g.getAttribute("unovis-series-key"),
      fill: r.getAttribute("fill"),
      x: num(r, "x"),
      y: num(r, "y"),
      width: num(r, "width"),
      height: num(r, "height"),
    };
  });
const byKey = (el: HTMLElement) => new Map(cells(el).map((c) => [c.key, c]));
const texts = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.label}`)].map((t) => t.textContent);

describe("marimekko chart", () => {
  it("draws a cell per series in each column, in the series' colours, none for a 0", async () => {
    const { box } = stage();
    const chart = mountChart(box, MARIMEKKO, marimekkoRenderer);
    await settle();
    expect(cells(box).map((c) => c.key)).toEqual([
      "0:gardens",
      "0:pods",
      "0:lights",
      "1:gardens",
      "1:pods",
      "2:gardens",
      "2:pods",
      "2:lights",
    ]);
    const fills = new Map(cells(box).map((c) => [c.series, c.fill]));
    expect(fills).toEqual(
      new Map([
        ["key:gardens", "var(--color-chart-1)"],
        ["key:pods", "var(--color-chart-2)"],
        ["key:lights", "var(--color-chart-3)"],
      ]),
    );
    chart.destroy();
  });

  it("makes each column as wide as its share, each cell as tall as its share of it", async () => {
    const { box } = stage();
    const chart = mountChart(box, MARIMEKKO, marimekkoRenderer);
    await settle();
    const c = byKey(box);
    // The gap takes 2px from every cell's width and height.
    const width = (key: string) => c.get(key)!.width + 2;
    const height = (key: string) => c.get(key)!.height + 2;
    // Columns of 100, 60 and 40: half, three tenths and a fifth of the plot.
    expect(width("0:gardens") / width("1:gardens")).toBeCloseTo(100 / 60, 1);
    expect(width("1:gardens") / width("2:gardens")).toBeCloseTo(60 / 40, 1);
    // Online's cells: 60, 30 and 10 of its 100, bottom to top.
    expect(height("0:gardens") / height("0:pods")).toBeCloseTo(2, 1);
    expect(height("0:pods") / height("0:lights")).toBeCloseTo(3, 1);
    expect(c.get("0:gardens")!.y).toBeGreaterThan(c.get("0:pods")!.y);
    // Every column fills the plot's height: Retail's 30 and 30 of 60 are half each.
    expect(height("1:gardens")).toBeCloseTo(height("1:pods"), 0);
    expect(height("1:gardens") + height("1:pods")).toBeCloseTo(
      height("0:gardens") + height("0:pods") + height("0:lights"),
      0,
    );
    // Side by side, in the data's order, 2px apart.
    expect(c.get("1:gardens")!.x).toBeCloseTo(c.get("0:gardens")!.x + width("0:gardens"), 1);
    chart.destroy();
  });

  it("writes each cell's share of its column where it fits, and none with labels off", async () => {
    const { box } = stage();
    const chart = mountChart(box, MARIMEKKO, marimekkoRenderer);
    await settle();
    expect(texts(box)).toEqual(expect.arrayContaining(["60%", "30%", "50%"]));
    chart.update({ ...MARIMEKKO, labels: false });
    await settle();
    expect(texts(box)).toHaveLength(0);
    chart.destroy();
  });

  it("steps through every cell drawn, column by column, with both shares", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(
      box,
      {
        ...MARIMEKKO,
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
      },
      marimekkoRenderer,
    );
    await settle();
    press("Home");
    expect(live.textContent).toBe(
      "Online. Gardens: $60, Share of column: 60%, Share of total: 30%",
    );
    const active = () =>
      [...box.querySelectorAll(`.${S.segment}.chart__mark--active`)].map(
        (g) => (g as Element & { __data__: { key: string } }).__data__.key,
      );
    expect(active()).toEqual(["0:gardens"]);
    press("End");
    expect(live.textContent).toBe(
      "Partners. Lighting: $10, Share of column: 25%, Share of total: 5%",
    );
    // Retail's Lighting is 0: drawn as nothing, and not a step.
    for (let i = 0; i < 3; i++) press("ArrowLeft");
    expect(live.textContent).toBe(
      "Retail. Seed pods: $30, Share of column: 50%, Share of total: 15%",
    );
    chart.destroy();
  });

  it("lays the columns out again without a hidden series, and keeps the others' colours", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...MARIMEKKO, hidden: ["gardens"] }, marimekkoRenderer);
    await settle();
    expect(cells(box).map((c) => c.series)).not.toContain("key:gardens");
    expect(new Set(cells(box).map((c) => c.fill))).toEqual(
      new Set(["var(--color-chart-2)", "var(--color-chart-3)"]),
    );
    // Columns of 40, 30 and 30 now.
    const c = byKey(box);
    expect((c.get("0:pods")!.width + 2) / (c.get("1:pods")!.width + 2)).toBeCloseTo(40 / 30, 1);
    press("Home");
    expect(live.textContent).toBe(
      "Online. Seed pods: 30, Share of column: 75%, Share of total: 30%",
    );
    chart.destroy();
  });

  it("sets back every series but the legend's", async () => {
    const { box, hover } = stage();
    const chart = mountChart(box, MARIMEKKO, marimekkoRenderer);
    await settle();
    const muted = () =>
      new Set(
        [...box.querySelectorAll(`.${S.segment}.chart__mark--muted`)].map((g) =>
          g.getAttribute("unovis-series-key"),
        ),
      );
    hover("pods");
    expect(muted()).toEqual(new Set(["key:gardens", "key:lights"]));
    hover(null);
    expect(muted()).toEqual(new Set());
    chart.destroy();
  });

  it("counts a missing or negative value as 0", async () => {
    const { box } = stage();
    const data = [
      { channel: "Online", gardens: 50, pods: -20, lights: null },
      { channel: "Retail", gardens: 50 },
    ];
    const chart = mountChart(box, { ...MARIMEKKO, data }, marimekkoRenderer);
    await settle();
    expect(cells(box).map((c) => c.key)).toEqual(["0:gardens", "1:gardens"]);
    const c = byKey(box);
    expect(c.get("0:gardens")!.width).toBeCloseTo(c.get("1:gardens")!.width, 1);
    chart.destroy();
  });
});
