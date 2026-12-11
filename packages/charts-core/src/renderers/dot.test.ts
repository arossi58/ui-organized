// @vitest-environment jsdom
/**
 * The dot chart, in jsdom: a row per category, a dot per series value, and
 * each variant's lines; the value axis each variant takes; and the keyboard's
 * steps through the rows.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each dot's place is read off its attributes. Which row the pointer reads
 * needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Axis } from "@unovis/ts/components/axis";
import { Plotline } from "@unovis/ts/components/plotline";

import { DotRows } from "../custom/dots.js";
import { CHART_MARKS } from "../marks.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { dotRenderer, type DotChartSpec } from "./dot.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const STORES = [
  { store: "Leeds", last: 42, now: 58 },
  { store: "Bristol", last: 35, now: 31 },
  { store: "Glasgow", last: 50, now: 64 },
  { store: "Cardiff", last: 28, now: null },
];

const DOT: DotChartSpec = {
  kind: "dot",
  data: STORES,
  index: "store",
  series: [
    { key: "last", label: "Last year" },
    { key: "now", label: "This year" },
  ],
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

const S = DotRows.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const rows = (el: HTMLElement) => [...el.querySelectorAll(`.${S.row}`)];
/** Each row's dots: series key, centre and fill. */
const dots = (row: Element) =>
  [...row.querySelectorAll(`.${S.dot}`)].map((c) => ({
    key: c.getAttribute("unovis-series-key"),
    x: num(c, "cx"),
    y: num(c, "cy"),
    fill: c.getAttribute("fill"),
    r: num(c, "r"),
  }));
const lines = (row: Element, cls: string) =>
  [...row.querySelectorAll(`.${cls}`)].map((l) => ({
    x1: num(l, "x1"),
    y1: num(l, "y1"),
    x2: num(l, "x2"),
    y2: num(l, "y2"),
    stroke: l.getAttribute("stroke"),
    width: num(l, "stroke-width"),
  }));
const tickText = (el: HTMLElement, axis: number) =>
  [...el.querySelectorAll(`.${Axis.selectors.axis}`)[axis]!.querySelectorAll("g.tick text")].map(
    (t) => t.textContent,
  );
const zeroLines = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${Plotline.selectors.plotline}`)].filter(
    (line) => (line.parentElement as SVGGElement | null)?.style.display !== "none",
  );

describe("dot chart", () => {
  it("draws a row per category, down the plot, with a dot per value across it", async () => {
    const { box } = stage();
    const chart = mountChart(box, DOT, dotRenderer);
    await settle();
    const drawn = rows(box);
    expect(drawn).toHaveLength(4);
    const leeds = dots(drawn[0]!);
    expect(leeds.map((d) => d.key)).toEqual(["key:last", "key:now"]);
    expect(leeds.map((d) => d.fill)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    expect(leeds[0]!.r).toBe(CHART_MARKS.scatterPointSize / 2);
    // Both of a row's dots on its line, the larger value further right.
    expect(leeds[0]!.y).toBe(leeds[1]!.y);
    expect(leeds[1]!.x).toBeGreaterThan(leeds[0]!.x);
    // Rows down the plot in the data's order.
    const ys = drawn.map((row) => dots(row)[0]!.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    // Cardiff has no value this year: one dot.
    expect(dots(drawn[3]!).map((d) => d.key)).toEqual(["key:last"]);
    // A dot plot draws no lines of its own.
    expect(box.querySelectorAll(`.${S.stem}, .${S.connector}`)).toHaveLength(0);
    chart.destroy();
  });

  it("reads a dot plot's axis from the data, and a lollipop's from zero", async () => {
    const { box } = stage();
    const chart = mountChart(box, DOT, dotRenderer);
    await settle();
    // Values run 28 to 64: the axis is rounded out to ticks, not down to 0.
    expect(tickText(box, 0)).toEqual(["20", "30", "40", "50", "60", "70"]);
    chart.update({ ...DOT, variant: "lollipop" });
    await settle();
    expect(tickText(box, 0)[0]).toBe("0");
    chart.destroy();
  });

  it("puts each lollipop on a stem from zero, its series side by side in the row", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...DOT, variant: "lollipop" }, dotRenderer);
    await settle();
    const leeds = rows(box)[0]!;
    const stems = lines(leeds, S.stem);
    const [last, now] = dots(leeds);
    expect(stems).toHaveLength(2);
    expect(stems.map((s) => s.stroke)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    expect(stems[0]!.width).toBe(CHART_MARKS.lineWidth);
    // Each stem runs from the same baseline to its dot.
    expect(stems[0]!.x1).toBe(stems[1]!.x1);
    expect([stems[0]!.x2, stems[0]!.y2]).toEqual([last!.x, last!.y]);
    expect([stems[1]!.x2, stems[1]!.y2]).toEqual([now!.x, now!.y]);
    // Either side of the row's line, the same distance apart.
    const line = (stems[0]!.y1 + stems[1]!.y1) / 2;
    expect(stems[0]!.y1).toBeLessThan(line);
    expect(stems[1]!.y1 - line).toBeCloseTo(line - stems[0]!.y1, 5);
    chart.destroy();
  });

  it("joins a dumbbell's dots with a bar from the least to the most", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...DOT, variant: "dumbbell" }, dotRenderer);
    await settle();
    const [leeds, bristol, , cardiff] = rows(box);
    const bar = lines(leeds!, S.connector);
    expect(bar).toHaveLength(1);
    const [last, now] = dots(leeds!);
    expect([bar[0]!.x1, bar[0]!.x2]).toEqual([last!.x, now!.x]);
    expect(bar[0]!.width).toBe(CHART_MARKS.dumbbellWidth);
    expect(bar[0]!.stroke).toBeNull();
    // Bristol fell: the bar still runs left to right, from this year to last.
    const fell = lines(bristol!, S.connector)[0]!;
    const [was, is] = dots(bristol!);
    expect([fell.x1, fell.x2]).toEqual([is!.x, was!.x]);
    // A row with one value has nothing to join.
    expect(lines(cardiff!, S.connector)).toHaveLength(0);
    chart.destroy();
  });

  it("runs rows across and values up when vertical", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...DOT, orientation: "vertical" }, dotRenderer);
    await settle();
    const firsts = rows(box).map((row) => dots(row)[0]!);
    const xs = firsts.map((d) => d.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    const [last, now] = dots(rows(box)[0]!);
    expect(last!.x).toBe(now!.x);
    // More is higher up.
    expect(now!.y).toBeLessThan(last!.y);
    chart.destroy();
  });

  it("leaves a hidden series out, and steps through the rows in the data's order", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...DOT, hidden: ["last"] }, dotRenderer);
    await settle();
    expect(rows(box).map((row) => dots(row).map((d) => d.key))).toEqual([
      ["key:now"],
      ["key:now"],
      ["key:now"],
      [],
    ]);
    press("ArrowRight");
    expect(live.textContent).toBe("Leeds. This year: 58");
    expect(rows(box)[0]!.classList.contains("chart__mark--active")).toBe(true);
    press("End");
    expect(live.textContent).toBe("Cardiff. This year: –");
    expect(rows(box)[0]!.classList.contains("chart__mark--active")).toBe(false);
    expect(rows(box)[3]!.classList.contains("chart__mark--active")).toBe(true);
    chart.destroy();
  });

  it("reads every shown series in a row's readout", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...DOT, valueFormat: { style: "percent" } }, dotRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("Leeds. Last year: 4,200%, This year: 5,800%");
    chart.destroy();
  });

  it("leaves out values past a fixed end of the axis", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...DOT, yDomain: [30, 60] }, dotRenderer);
    await settle();
    // Leeds this year (58) is in; Glasgow's 64, Cardiff's 28 are not.
    expect(rows(box).map((row) => dots(row).length)).toEqual([2, 2, 1, 0]);
    chart.destroy();
  });

  it("draws a zero line where values cross zero, and references against the rows", async () => {
    const { box } = stage();
    const data = [
      { team: "Support", change: -4 },
      { team: "Sales", change: 9 },
    ];
    const chart = mountChart(
      box,
      {
        ...DOT,
        data,
        index: "team",
        series: [{ key: "change", label: "Change" }],
        variant: "lollipop",
        references: [{ label: "Goal", value: 5 }],
      },
      dotRenderer,
    );
    await settle();
    expect(zeroLines(box)).toHaveLength(2);
    expect(box.querySelector(".chart__reference text")?.textContent).toBe("Goal");
    // A stem below zero runs from the baseline the other way.
    const [down] = lines(rows(box)[0]!, S.stem);
    expect(down!.x2).toBeLessThan(down!.x1);
    chart.destroy();
  });

  it("sets back every other series for the legend entry picked", async () => {
    const { box } = stage();
    const figure = document.createElement("figure");
    box.parentElement!.before(figure);
    figure.append(box.parentElement!);
    const legend = figure.appendChild(document.createElement("button"));
    legend.className = "chart__legend-item";
    legend.dataset.series = "now";
    const chart = mountChart(box, { ...DOT, variant: "lollipop" }, dotRenderer);
    await settle();
    legend.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    const muted = [...box.querySelectorAll(".chart__mark--muted")];
    expect(muted.length).toBe(4 + 4);
    expect(muted.every((el) => el.getAttribute("unovis-series-key") === "key:last")).toBe(true);
    box.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(0);
    chart.destroy();
  });

  it("redraws in place when the data, the variant's lines or a hidden series change", async () => {
    const { box } = stage();
    const chart = mountChart(box, DOT, dotRenderer);
    await settle();
    const svg = box.querySelector("svg");
    const first = rows(box)[0];
    chart.update({ ...DOT, data: STORES.slice(0, 2), hidden: ["now"] });
    await settle();
    expect(box.querySelector("svg")).toBe(svg);
    expect(rows(box)).toHaveLength(2);
    expect(rows(box)[0]).toBe(first);
    expect(dots(rows(box)[0]!).map((d) => d.key)).toEqual(["key:last"]);
    chart.destroy();
  });
});
