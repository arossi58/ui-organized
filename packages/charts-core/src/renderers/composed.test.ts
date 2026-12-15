// @vitest-environment jsdom
/**
 * Composed charts and the second value axis.
 *
 * jsdom has no layout, so the axes' label widths are stand-ins; the plot box
 * is given a width, which fixes where each value lands. That is enough to
 * check the second axis' promise: its labels sit on the first axis'
 * gridlines, and a value is drawn where its label says. How the labels fit is
 * the browser's to check.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { GroupedBar } from "@unovis/ts/components/grouped-bar";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { RIGHT_AXIS_CLASS } from "../custom/right-axis.js";
import { composedRenderer, type ComposedChartSpec } from "./composed.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DATA = [
  { month: "Jan", visits: 120, rate: 0.04 },
  { month: "Feb", visits: 160, rate: 0.025 },
  { month: "Mar", visits: 90, rate: 0.03 },
  { month: "Apr", visits: 200, rate: 0.045 },
];
const SPEC: ComposedChartSpec = {
  kind: "composed",
  data: DATA,
  index: "month",
  series: [
    { key: "visits", label: "Visits", type: "bar" },
    { key: "rate", label: "Rate", type: "line", axis: "secondary" },
  ],
  secondaryValueFormat: { style: "percent", maximumFractionDigits: 1 },
  height: 200,
  locale: "en-US",
};
const WIDTH = 480;

/** The frame's stage, as an adapter renders it. */
function stage() {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  for (const { key } of SPEC.series) {
    const button = legend.appendChild(document.createElement("button"));
    button.className = "chart__legend-item";
    button.dataset.series = key;
  }
  const root = figure.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const plot = root.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  Object.defineProperty(plot, "clientWidth", { configurable: true, value: WIDTH });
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
  return { plot, live, press, hover };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
/** The y of each tick of an axis' group, by its label. */
function ticksOf(axis: Element | null): Map<string, number> {
  const ticks = new Map<string, number>();
  for (const tick of axis?.querySelectorAll("g.tick") ?? []) {
    const text = tick.querySelector("text")?.textContent ?? "";
    const y = Number(
      /translate\([^,]+,\s*([-\d.]+)\)/.exec(tick.getAttribute("transform") ?? "")?.[1],
    );
    if (text) ticks.set(text, y);
  }
  return ticks;
}
const rightAxis = (plot: Element) => plot.querySelector(`.${RIGHT_AXIS_CLASS}`);
/**
 * The left axis: the container's own y axis. Unovis sets its type after
 * making it, so it carries no `axis-type`; its ticks are the ones stacked
 * down x = 0 that the right axis does not hold.
 */
const leftAxis = (plot: Element) =>
  [...plot.querySelectorAll('[class*="axis-component"]')].find(
    (g) =>
      !g.classList.contains(RIGHT_AXIS_CLASS) &&
      /^translate\(0,/.test(g.querySelector("g.tick")?.getAttribute("transform") ?? ""),
  );
/** A transform's translation. */
const offset = (el: Element | null) =>
  (/translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(el?.getAttribute("transform") ?? "") ?? [])
    .slice(1)
    .map(Number);
const muted = (plot: Element) => [
  ...new Set(
    [...plot.querySelectorAll(".chart__mark--muted")].map((el) =>
      el.getAttribute("unovis-series-key"),
    ),
  ),
];

describe("composed", () => {
  it("draws bars against the left axis and a line against the right, on one set of gridlines", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    expect(plot.querySelectorAll(`.${GroupedBar.selectors.barGroup}`)).toHaveLength(4);
    const left = ticksOf(leftAxis(plot)!);
    const right = ticksOf(rightAxis(plot));
    expect([...left.keys()]).toEqual(["0", "50", "100", "150", "200"]);
    // The rate's own round steps, one on each of the left axis' gridlines.
    expect([...right.keys()]).toEqual(["2.5%", "3%", "3.5%", "4%", "4.5%"]);
    expect([...right.values()]).toEqual([...left.values()]);
    // One set of gridlines: the left axis draws them, the right draws none.
    const gridTicks = (axis: Element) => axis.querySelectorAll('[class*="grid"] g.tick').length;
    expect(gridTicks(leftAxis(plot)!)).toBe(5);
    expect(gridTicks(rightAxis(plot)!)).toBe(0);
    chart.destroy();
    expect(plot.querySelector("svg")).toBeNull();
  });

  it("draws a secondary value where the right axis labels it", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    const right = ticksOf(rightAxis(plot));
    // January's rate is 4%: its point is on the 4% gridline, which is the
    // left axis' 150. Both are in the plot's frame, the axes' groups being
    // offset by the same top margin; d3 sets ticks half a pixel off, for a
    // crisp 1px line, at a device pixel ratio of 1.
    const line = plot.querySelector("path[class*='linePath']");
    const [, , y] = /^M\s*([-\d.]+)[ ,]([-\d.]+)/.exec(line?.getAttribute("d") ?? "")!.map(Number);
    expect(Math.abs(y! - right.get("4%")!)).toBeLessThanOrEqual(0.5);
    expect(right.get("4%")).toBe(ticksOf(leftAxis(plot)!).get("150"));
    chart.destroy();
  });

  it("sets the right axis at the plot's right edge, in a margin of its own, never clipped", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    const axis = rightAxis(plot)!;
    const [x] = offset(axis);
    // Between the plot and the box's edge, with room left for its labels.
    expect(x).toBeGreaterThan(WIDTH / 2);
    expect(x).toBeLessThan(WIDTH - 14);
    expect((axis as SVGGElement).style.clipPath).toBe("");
    chart.destroy();
  });

  it("reads out every value as the data has it, from the keyboard", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. Visits: 120, Rate: 4%");
    press("End");
    expect(live.textContent).toBe("Apr. Visits: 200, Rate: 4.5%");
    press("Escape");
    chart.destroy();
  });

  it("aligns both zeros when both axes' marks grow from zero", async () => {
    const { plot } = stage();
    const spec: ComposedChartSpec = {
      ...SPEC,
      // From 3 up: left to itself, this axis would start at 2.5, off the 0 gridline.
      data: DATA.map((d, i) => ({ ...d, signups: [3, 9, 4, 6][i] })),
      series: [
        { key: "visits", label: "Visits", type: "bar" },
        { key: "signups", label: "Signups", type: "bar", axis: "secondary" },
      ],
      secondaryValueFormat: undefined,
    };
    const chart = mountChart(plot, spec, composedRenderer);
    await settle();
    const right = ticksOf(rightAxis(plot));
    expect([...right.keys()]).toEqual(["0", "2.5", "5", "7.5", "10"]);
    expect(right.get("0")).toBe(ticksOf(leftAxis(plot)!).get("0"));
    chart.destroy();
  });

  it("widens the left axis below zero for right-axis bars that go below it, so the zeros still meet", async () => {
    const { plot } = stage();
    const spec: ComposedChartSpec = {
      ...SPEC,
      // Visits never go below 0; the change in signups does.
      data: DATA.map((d, i) => ({ ...d, change: [-4, 6, -2, 8][i] })),
      series: [
        { key: "visits", label: "Visits", type: "bar" },
        { key: "change", label: "Change", type: "bar", axis: "secondary" },
      ],
      secondaryValueFormat: undefined,
    };
    const chart = mountChart(plot, spec, composedRenderer);
    await settle();
    const left = ticksOf(leftAxis(plot)!);
    const right = ticksOf(rightAxis(plot));
    expect(Number([...left.keys()][0]!.replace("−", "-"))).toBeLessThan(0);
    expect(Number([...right.keys()][0]!.replace("−", "-"))).toBeLessThanOrEqual(-4);
    expect(right.get("0")).toBeDefined();
    expect(right.get("0")).toBe(left.get("0"));
    chart.destroy();
  });

  it("leaves a right axis of lines alone where a bar is on the left", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    // The rate runs 2.5% to 4.5%: a line is read by position, so its axis
    // starts near it, not at 0.
    expect([...ticksOf(rightAxis(plot)).keys()][0]).toBe("2.5%");
    chart.destroy();
  });

  it("draws references on the left axis, stretching it to reach them, and a zero line where it crosses 0", async () => {
    const { plot } = stage();
    const spec: ComposedChartSpec = {
      ...SPEC,
      references: [
        { label: "Target", value: 260 },
        { label: "Quiet weeks", from: 60, to: 100 },
      ],
    };
    const chart = mountChart(plot, spec, composedRenderer);
    await settle();
    expect(plot.querySelectorAll(".chart__reference")).toHaveLength(2);
    expect([...ticksOf(leftAxis(plot)!).keys()].at(-1)).toBe("300");
    // Their labels take a gutter between the plot and the right axis: the
    // axis keeps its place at the box's edge, and the plot narrows.
    const plain = stage();
    const without = mountChart(plain.plot, SPEC, composedRenderer);
    await settle();
    expect(offset(rightAxis(plot))[0]).toBe(offset(rightAxis(plain.plot))[0]);
    const lastBar = (p: Element) =>
      offset([...p.querySelectorAll(`.${GroupedBar.selectors.barGroup}`)].at(-1)!)[0]!;
    expect(lastBar(plot)).toBeLessThan(lastBar(plain.plot) - 20);
    without.destroy();
    chart.destroy();
  });

  it("fixes the left axis' ends to `yDomain`, and the right axis follows", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, yDomain: [0, 400] }, composedRenderer);
    await settle();
    const left = ticksOf(leftAxis(plot)!);
    const right = ticksOf(rightAxis(plot));
    expect([...left.keys()].at(-1)).toBe("400");
    expect(right.size).toBe(left.size);
    chart.destroy();
  });

  it("writes the right axis' ticks apart, however fine its steps", async () => {
    const { plot } = stage();
    // Steps of 0.005 from 0.025: two digits would print 0.03 twice.
    const chart = mountChart(plot, { ...SPEC, secondaryValueFormat: undefined }, composedRenderer);
    await settle();
    expect([...ticksOf(rightAxis(plot)).keys()]).toEqual([
      "0.025",
      "0.03",
      "0.035",
      "0.04",
      "0.045",
    ]);
    chart.destroy();
  });

  it("draws one axis when no series is on the second, or every series is", async () => {
    for (const axis of ["primary", "secondary"] as const) {
      const { plot } = stage();
      const chart = mountChart(
        plot,
        { ...SPEC, series: SPEC.series.map((s) => ({ ...s, axis })) },
        composedRenderer,
      );
      await settle();
      expect(rightAxis(plot)).toBeNull();
      chart.destroy();
    }
  });

  it("keeps the right axis while the legend hides its only series", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, hidden: ["rate"] }, composedRenderer);
    await settle();
    expect([...ticksOf(rightAxis(plot)).keys()]).toEqual(["2.5%", "3%", "3.5%", "4%", "4.5%"]);
    expect(plot.querySelector("path[class*='linePath']")).toBeNull();
    chart.destroy();
  });

  it("sets back the other series while the legend is on one", async () => {
    const { plot, hover } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    hover("rate");
    expect(muted(plot)).toEqual(["key:visits"]);
    hover(null);
    expect(muted(plot)).toEqual([]);
    chart.destroy();
  });

  it("updates in place: new values relabel the right axis", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    const svg = plot.querySelector("svg");
    chart.update({ ...SPEC, data: DATA.map((d) => ({ ...d, rate: d.rate * 10 })) });
    await settle();
    expect(plot.querySelector("svg")).toBe(svg);
    expect([...ticksOf(rightAxis(plot)).keys()]).toEqual(["25%", "30%", "35%", "40%", "45%"]);
    chart.destroy();
  });

  it("redraws from scratch when the theme changes, leaving one of each axis", async () => {
    const theme = document.body.appendChild(document.createElement("div"));
    const plot = theme.appendChild(document.createElement("div"));
    Object.defineProperty(plot, "clientWidth", { configurable: true, value: WIDTH });
    const chart = mountChart(plot, SPEC, composedRenderer);
    await settle();
    const first = plot.querySelector("svg");
    plot.style.setProperty("--spacing-space-02", "12px");
    theme.setAttribute("style", "--spacing-space-02: 12px");
    // Waited for, not timed, as radar's is: a loaded runner can take longer
    // than any fixed pause to land the redraw.
    await vi.waitFor(() => {
      expect(plot.querySelector("svg")).not.toBe(first);
      expect(plot.querySelectorAll("svg")).toHaveLength(1);
      expect(plot.querySelectorAll(`.${RIGHT_AXIS_CLASS}`)).toHaveLength(1);
      expect(leftAxis(plot)).toBeDefined();
    });
    chart.destroy();
  });
});
