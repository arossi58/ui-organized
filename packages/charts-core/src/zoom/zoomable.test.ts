// @vitest-environment jsdom
/**
 * A zoomable chart in jsdom: the plot box's layout, the range drawn, and what
 * the keys and the wheel ask for. The brush's drag is a browser test
 * (apps/storybook/interaction/charts.spec.ts): jsdom lays nothing out.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { composedChartModel } from "../models/composed.js";
import { candlestickChartModel } from "../models/candlestick.js";
import { xyChartModel } from "../models/xy.js";
import { mountChart } from "../mount.js";
import { composedRenderer } from "../renderers/composed.js";
import { candlestickRenderer } from "../renderers/candlestick.js";
import { xyRenderer, type XYChartSpec } from "../renderers/xy.js";
import { installChartTestDom } from "../testing.js";
import type { ChartZoomRange } from "../types.js";
import { ZOOM_STRIP_HEIGHT, type ChartZoomLoader } from "./spec.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const loadZoom: ChartZoomLoader = () => import("./index.js");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];
const DATA = MONTHS.map((month, i) => ({
  month,
  a: 10 + i,
  open: 10 + i,
  high: 14 + i,
  low: 8 + i,
  close: 12 + i,
}));
const SERIES = [{ key: "a", label: "Alpha" }];

function stage(width = 480) {
  const root = document.body.appendChild(document.createElement("div"));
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

/** Until the zoom module is in and the plot drawn, or `settle`'s 50ms when it never will be. */
async function settle(plot?: HTMLElement) {
  for (let waited = 0; waited < 3000; waited += 25) {
    await new Promise((resolve) => setTimeout(resolve, 25));
    if (!plot ? waited >= 25 : plot.querySelector(".chart__zoom-view svg")) return;
  }
}

function line(extra: Partial<XYChartSpec> = {}) {
  const asked: Array<ChartZoomRange | null> = [];
  const spec: XYChartSpec = {
    kind: "line",
    data: DATA,
    index: "month",
    series: SERIES,
    height: 200,
    locale: "en-US",
    zoom: true,
    loadZoom,
    onZoomRangeChange: (range) => asked.push(range),
    ...extra,
  };
  return { spec, asked };
}

describe("a zoomable chart", () => {
  it("draws its plot over a brush strip, inside the plot box", async () => {
    const { plot } = stage();
    const { spec } = line();
    mountChart(plot, spec, xyRenderer);
    await settle(plot);
    const [view, strip] = [...plot.children] as HTMLElement[];
    expect(view?.className).toBe("chart__zoom-view");
    expect(view?.style.height).toBe("200px");
    expect(view?.querySelector("svg")).not.toBeNull();
    expect(strip?.className).toBe("chart__brush");
    expect(strip?.style.height).toBe(`${ZOOM_STRIP_HEIGHT}px`);
    expect(strip?.querySelector("svg")).not.toBeNull();
    expect(plot.getAttribute("data-zoom-span")).toBe("0-7");
    expect(plot.hasAttribute("data-zoomed")).toBe(false);
  });

  it("draws nothing of it without zoom, or without a loader", async () => {
    const { plot } = stage();
    mountChart(plot, { ...line().spec, zoom: false }, xyRenderer);
    const other = stage();
    mountChart(other.plot, { ...line().spec, loadZoom: undefined }, xyRenderer);
    await settle();
    for (const box of [plot, other.plot]) {
      expect(box.querySelector(".chart__zoom-view, .chart__brush")).toBeNull();
      expect(box.querySelector(":scope > svg")).not.toBeNull();
    }
  });

  it("steps through the range's rows only, and keeps a step on its row", async () => {
    const { plot, live, press } = stage();
    const { spec } = line({ zoomRange: { from: "Mar", to: "Jun" } });
    const chart = mountChart(plot, spec, xyRenderer);
    await settle(plot);
    expect(plot.getAttribute("data-zoom-span")).toBe("2-5");
    expect(plot.hasAttribute("data-zoomed")).toBe(true);
    press("Home");
    expect(live.textContent).toMatch(/^Mar/);
    press("End");
    expect(live.textContent).toMatch(/^Jun/);
    // A wider range keeps the step on June, now the fifth step.
    chart.update({ ...spec, zoomRange: { from: "Feb", to: "Aug" } });
    expect(live.textContent).toBe("Feb–Aug");
    press("ArrowLeft");
    expect(live.textContent).toMatch(/^May/);
  });

  it("asks for ranges with + - 0, around the step shown", async () => {
    const { plot, press } = stage();
    const { spec, asked } = line();
    const chart = mountChart(plot, spec, xyRenderer);
    await settle(plot);
    press("ArrowRight"); // Jan
    press("ArrowRight"); // Feb
    press("+");
    expect(asked.at(-1)).toEqual({ from: "Jan", to: "May" });
    // The parent passes it back.
    chart.update({ ...spec, zoomRange: asked.at(-1)! });
    expect(plot.getAttribute("data-zoom-span")).toBe("0-4");
    // Still on February, now the second of five steps.
    press("=");
    expect(asked.at(-1)).toEqual({ from: "Feb", to: "Apr" });
    press("-");
    // From the range asked for, not yet drawn.
    expect(asked.at(-1)).toEqual({ from: "Feb", to: "Jun" });
    press("0");
    expect(asked.at(-1)).toBeNull();
  });

  it("moves the range a row along when an arrow passes its end", async () => {
    const { plot, live, press } = stage();
    const { spec, asked } = line({ zoomRange: { from: "Mar", to: "Jun" } });
    const chart = mountChart(plot, spec, xyRenderer);
    await settle(plot);
    press("End");
    press("ArrowRight");
    expect(asked.at(-1)).toEqual({ from: "Apr", to: "Jul" });
    chart.update({ ...spec, zoomRange: asked.at(-1)! });
    // The step is on July, and says so.
    expect(live.textContent).toMatch(/^Jul/);
    press("Home");
    press("ArrowLeft");
    expect(asked.at(-1)).toEqual({ from: "Mar", to: "Jun" });
  });

  it("zooms with Ctrl or Cmd and the wheel, and leaves a plain wheel to the page", async () => {
    const { plot } = stage();
    const { spec, asked } = line();
    mountChart(plot, spec, xyRenderer);
    await settle(plot);
    const plain = new WheelEvent("wheel", { deltaY: -100, bubbles: true, cancelable: true });
    plot.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(asked).toEqual([]);
    const zoom = new WheelEvent("wheel", {
      deltaY: -100,
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    plot.dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(true);
    expect(asked).toHaveLength(1);
    plot.dispatchEvent(
      new WheelEvent("wheel", { deltaY: 100, metaKey: true, bubbles: true, cancelable: true }),
    );
    expect(asked.at(-1)).toBeNull();
  });

  it("starts a windowed chart at its window, and zooms out past it", async () => {
    const { plot, press } = stage();
    const { spec, asked } = line({ window: 4 });
    mountChart(plot, spec, xyRenderer);
    await settle(plot);
    expect(plot.getAttribute("data-zoom-span")).toBe("4-7");
    press("-");
    // Every row of a windowed chart is a range: no range is its window.
    expect(asked.at(-1)).toEqual({ from: "Feb", to: "Aug" });
    press("-");
    expect(asked.at(-1)).toEqual({ from: "Jan", to: "Aug" });
  });

  it("zooms composed and candlestick charts too", async () => {
    for (const [build, renderer, input] of [
      [composedChartModel, composedRenderer, { series: [{ key: "a", label: "A", type: "bar" }] }],
      [candlestickChartModel, candlestickRenderer, {}],
    ] as const) {
      const { plot } = stage();
      const model = (build as unknown as typeof xyChartModel)(
        {
          kind: "line",
          data: DATA,
          index: "month",
          series: SERIES,
          height: 200,
          zoom: true,
          zoomRange: { from: "Feb", to: "Apr" },
          loadZoom,
          ...input,
        } as never,
        [],
      );
      expect(model.height).toBe(200 + ZOOM_STRIP_HEIGHT);
      expect(model.table.rows).toHaveLength(8);
      mountChart(plot, model.spec, renderer as never);
      await settle(plot);
      expect(plot.getAttribute("data-zoom-span")).toBe("1-3");
    }
  });
});

describe("the models of a zoomable chart", () => {
  it("make room for the strip and keep every row in the table", () => {
    const base = { kind: "line" as const, data: DATA, index: "month", series: SERIES, height: 200 };
    expect(xyChartModel(base, []).height).toBe(200);
    const zoomed = xyChartModel(
      { ...base, zoom: true, window: 3, zoomRange: { from: "Mar", to: "Apr" } },
      [],
    );
    expect(zoomed.height).toBe(200 + ZOOM_STRIP_HEIGHT);
    expect(zoomed.spec.height).toBe(200);
    expect(zoomed.table.rows).toHaveLength(8);
    // Without zoom, a window still keeps the table to its rows.
    expect(xyChartModel({ ...base, window: 3 }, []).table.rows).toHaveLength(3);
    // Horizontal bars never zoom.
    const bars = xyChartModel({ ...base, kind: "bar", orientation: "horizontal", zoom: true }, []);
    expect(bars.height).toBe(200);
  });
});
