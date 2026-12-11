// @vitest-environment jsdom
/**
 * The scatter chart, in jsdom: points placed by two fields, bubbles sized by a
 * third, groups coloured and toggled, and the keyboard's steps.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each point's place is read off its transform and its size off the datum
 * d3 bound to it. Which point the pointer reads needs real layout, so the
 * browser tests cover it (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Axis } from "@unovis/ts/components/axis";
import { Plotline } from "@unovis/ts/components/plotline";
import { Scatter } from "@unovis/ts/components/scatter";

import { CHART_MARKS } from "../marks.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { boundDatum } from "./mark-state.js";
import { scatterRenderer, type ScatterChartSpec } from "./scatter.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const CAMPAIGNS = [
  { name: "Spring sale", channel: "Search", spend: 1200, revenue: 4800, orders: 160 },
  { name: "Seed swap", channel: "Social", spend: 400, revenue: 900, orders: 40 },
  { name: "Herb kits", channel: "Search", spend: 2600, revenue: 7100, orders: 250 },
  { name: "Newsletter", channel: "Email", spend: 150, revenue: 2100, orders: 90 },
  { name: "Gift cards", channel: "Social", spend: 900, revenue: null, orders: 10 },
];

const SCATTER: ScatterChartSpec = {
  kind: "scatter",
  data: CAMPAIGNS,
  x: "spend",
  y: "revenue",
  index: "name",
  group: "channel",
  xLabel: "Ad spend",
  yLabel: "Revenue",
  groupLabel: "Channel",
  valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
  xFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it, with a plot box 480px wide. */
function stage() {
  const root = document.body.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const box = root.appendChild(document.createElement("div"));
  box.className = "chart__plot";
  Object.defineProperty(box, "clientWidth", { configurable: true, value: 480 });
  const surface = root.appendChild(document.createElement("div"));
  surface.className = "chart__focus";
  surface.tabIndex = 0;
  const live = root.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const press = (key: string) =>
    surface.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  return { box, live, press };
}

interface Drawn {
  name: string;
  x: number;
  y: number;
  size: number;
  fill: string;
  muted: boolean;
  active: boolean;
}

/** Each drawn point, in drawing order: its row's name, its place, its diameter and its fill. */
const points = (el: HTMLElement): Drawn[] =>
  [...el.querySelectorAll(`.${Scatter.selectors.point}`)].map((g) => {
    const d = boundDatum(g) as {
      row: Record<string, unknown>;
      _point: { sizePx: number; color: string };
    };
    const [, x, y] = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(g.getAttribute("transform")!)!;
    return {
      name: String(d.row.name),
      x: Number(x),
      y: Number(y),
      size: d._point.sizePx,
      fill: d._point.color,
      muted: g.classList.contains("chart__mark--muted"),
      active: g.classList.contains("chart__mark--active"),
    };
  });
const byName = (el: HTMLElement) => new Map(points(el).map((p) => [p.name, p]));
const axisLabels = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${Axis.selectors.label}`)].map((t) => t.textContent);
const tickText = (el: HTMLElement, axis: number) =>
  [...el.querySelectorAll(`.${Axis.selectors.axis}`)[axis]!.querySelectorAll("g.tick text")].map(
    (t) => t.textContent,
  );
const zeroLines = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${Plotline.selectors.plotline}`)].filter(
    (line) => (line.parentElement as SVGGElement | null)?.style.display !== "none",
  );

describe("scatter chart", () => {
  it("draws a point per row with both values, coloured by its group in the order groups appear", async () => {
    const { box } = stage();
    const chart = mountChart(box, SCATTER, scatterRenderer);
    await settle();
    const drawn = byName(box);
    // Gift cards has no revenue, so it has no point.
    expect([...drawn.keys()]).toEqual(["Spring sale", "Seed swap", "Herb kits", "Newsletter"]);
    expect(drawn.get("Spring sale")!.fill).toBe("var(--color-chart-1)");
    expect(drawn.get("Herb kits")!.fill).toBe("var(--color-chart-1)");
    expect(drawn.get("Seed swap")!.fill).toBe("var(--color-chart-2)");
    expect(drawn.get("Newsletter")!.fill).toBe("var(--color-chart-3)");
    // Every point is the same 10px without a size field.
    for (const p of drawn.values()) expect(p.size).toBe(CHART_MARKS.scatterPointSize);
    // More spend is further right, more revenue higher up.
    expect(drawn.get("Herb kits")!.x).toBeGreaterThan(drawn.get("Spring sale")!.x);
    expect(drawn.get("Herb kits")!.y).toBeLessThan(drawn.get("Spring sale")!.y);
    chart.destroy();
  });

  it("names each axis for its field, and rounds both out to ticks", async () => {
    const { box } = stage();
    const chart = mountChart(box, SCATTER, scatterRenderer);
    await settle();
    expect(axisLabels(box)).toEqual(["Ad spend", "Revenue"]);
    // Spend runs 150 to 2,600 and revenue 900 to 7,100: out to the ticks round them.
    expect(tickText(box, 0)).toEqual([
      "$0",
      "$500",
      "$1,000",
      "$1,500",
      "$2,000",
      "$2,500",
      "$3,000",
    ]);
    expect(tickText(box, 1)).toEqual(["$0", "$2,000", "$4,000", "$6,000", "$8,000"]);
    chart.destroy();
  });

  it("sizes a bubble's area by its value, and draws the largest first", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...SCATTER, size: "orders" }, scatterRenderer);
    await settle();
    const drawn = points(box);
    const largest = CHART_MARKS.bubbleMaxSize;
    const sizes = new Map(drawn.map((p) => [p.name, p.size]));
    expect(sizes.get("Herb kits")).toBe(largest);
    // A quarter of the largest value is half its diameter: a quarter of the area.
    expect(sizes.get("Newsletter")).toBeCloseTo(largest * Math.sqrt(90 / 250), 5);
    expect(sizes.get("Seed swap")).toBeCloseTo(largest * Math.sqrt(40 / 250), 5);
    // Largest underneath, so a small bubble is never covered by a large one.
    expect(drawn.map((p) => p.name)).toEqual([
      "Herb kits",
      "Spring sale",
      "Newsletter",
      "Seed swap",
    ]);
    chart.destroy();
  });

  it("draws a zero line where an axis crosses zero", async () => {
    const { box } = stage();
    const data = [
      { name: "A", change: -20, margin: 4 },
      { name: "B", change: 35, margin: -6 },
      { name: "C", change: 10, margin: 12 },
    ];
    const chart = mountChart(
      box,
      { ...SCATTER, data, x: "change", y: "margin", group: undefined },
      scatterRenderer,
    );
    await settle();
    expect(zeroLines(box)).toHaveLength(2);
    chart.update({ ...SCATTER, group: undefined });
    await settle();
    expect(zeroLines(box)).toHaveLength(0);
    chart.destroy();
  });

  it("leaves a hidden group's points out, and steps through the rest in the data's order", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...SCATTER, hidden: ["Social"] }, scatterRenderer);
    await settle();
    expect(points(box).map((p) => p.name)).toEqual(["Spring sale", "Herb kits", "Newsletter"]);
    press("ArrowRight");
    expect(live.textContent).toBe(
      "Spring sale. Ad spend: $1,200, Revenue: $4,800, Channel: Search",
    );
    expect(byName(box).get("Spring sale")!.active).toBe(true);
    press("End");
    expect(live.textContent).toBe("Newsletter. Ad spend: $150, Revenue: $2,100, Channel: Email");
    expect(byName(box).get("Spring sale")!.active).toBe(false);
    chart.destroy();
  });

  it("titles an unnamed point's readout with its group, and a bubble's with its size", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(
      box,
      { ...SCATTER, index: undefined, size: "orders", sizeLabel: "Orders" },
      scatterRenderer,
    );
    await settle();
    press("Home");
    expect(live.textContent).toBe("Search. Ad spend: $1,200, Revenue: $4,800, Orders: 160");
    chart.destroy();
  });

  it("skips points outside a fixed domain", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...SCATTER, xDomain: [0, 1000] }, scatterRenderer);
    await settle();
    expect(points(box).map((p) => p.name)).toEqual(["Seed swap", "Newsletter"]);
    press("End");
    expect(live.textContent).toMatch(/^Newsletter\./);
    chart.destroy();
  });

  it("sets back every other group's points for the legend entry picked", async () => {
    const { box } = stage();
    const figure = document.createElement("figure");
    box.parentElement!.before(figure);
    figure.append(box.parentElement!);
    const legend = figure.appendChild(document.createElement("button"));
    legend.className = "chart__legend-item";
    legend.dataset.series = "Search";
    const chart = mountChart(box, SCATTER, scatterRenderer);
    await settle();
    legend.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    const drawn = byName(box);
    expect(drawn.get("Spring sale")!.muted).toBe(false);
    expect(drawn.get("Herb kits")!.muted).toBe(false);
    expect(drawn.get("Seed swap")!.muted).toBe(true);
    expect(drawn.get("Newsletter")!.muted).toBe(true);
    box.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(points(box).some((p) => p.muted)).toBe(false);
    chart.destroy();
  });

  it("places dates across, written as dates", async () => {
    const { box, live, press } = stage();
    const data = [
      { day: new Date(2026, 10, 2), basket: 42, name: "Order 1" },
      { day: new Date(2026, 10, 9), basket: 58, name: "Order 2" },
      { day: new Date(2026, 10, 23), basket: 31, name: "Order 3" },
    ];
    const chart = mountChart(
      box,
      {
        ...SCATTER,
        data,
        x: "day",
        y: "basket",
        group: undefined,
        xLabel: "Day",
        yLabel: "Basket",
        xFormat: { month: "short", day: "numeric" },
      },
      scatterRenderer,
    );
    await settle();
    const drawn = points(box);
    expect(drawn[1]!.x).toBeGreaterThan(drawn[0]!.x);
    expect(drawn[2]!.x).toBeGreaterThan(drawn[1]!.x);
    press("Home");
    expect(live.textContent).toBe("Order 1. Day: Nov 2, Basket: $42");
    chart.destroy();
  });

  it("redraws in place when the data, a size or a hidden group changes", async () => {
    const { box } = stage();
    const chart = mountChart(box, SCATTER, scatterRenderer);
    await settle();
    const svg = box.querySelector("svg");
    chart.update({ ...SCATTER, size: "orders", hidden: ["Email"] });
    await settle();
    expect(box.querySelector("svg")).toBe(svg);
    expect(points(box).map((p) => p.name)).toEqual(["Herb kits", "Spring sale", "Seed swap"]);
    chart.destroy();
  });
});
