// @vitest-environment jsdom
/**
 * The candlestick chart, in jsdom: a candle per period with a body from its
 * open to its close and a wick from its low to its high, hollow when it rose
 * and filled when it fell, and the keyboard's steps through them.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each candle's place is read off its attributes. Which candle the pointer
 * reads needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Axis } from "@unovis/ts/components/axis";

import { Candles, HOLLOW_MIN_WIDTH } from "../custom/candles.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import {
  candlestickRenderer,
  candleTicks,
  wholeTicks,
  type CandlestickChartSpec,
} from "./candlestick.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** A week of prices: a rise, a fall, an unchanged day, a day missing its high, and a rise. */
const WEEK = [
  { day: "Mar 2", open: 100, high: 104, low: 99, close: 103 },
  { day: "Mar 3", open: 103, high: 105, low: 97, close: 98 },
  { day: "Mar 4", open: 98, high: 101, low: 96, close: 98 },
  { day: "Mar 5", open: 99, high: null, low: 95, close: 97 },
  { day: "Mar 6", open: 97, high: 108, low: 96, close: 107 },
];

const CANDLESTICK: CandlestickChartSpec = {
  kind: "candlestick",
  data: WEEK,
  index: "day",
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

const S = Candles.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const groups = (el: HTMLElement) => [...el.querySelectorAll(`.${S.candle}`)];
/** Each candle: its kind, its body's paint and box, and its wick's two segments. */
const candles = (el: HTMLElement) =>
  groups(el).map((g) => {
    const body = g.querySelector(`.${S.body}`)!;
    const wick = g.querySelector(`.${S.wick}`)!.getAttribute("d")!;
    const [, x, high, top, bottom, low] = wick
      .match(/^M([\d.-]+),([\d.-]+)V([\d.-]+)M[\d.-]+,([\d.-]+)V([\d.-]+)$/)!
      .map(Number);
    return {
      kind: g.getAttribute("unovis-series-key"),
      fill: body.getAttribute("fill"),
      stroke: body.getAttribute("stroke"),
      x: num(body, "x"),
      y: num(body, "y"),
      width: num(body, "width"),
      height: num(body, "height"),
      wick: { x: x!, high: high!, top: top!, bottom: bottom!, low: low! },
    };
  });
const tickText = (el: HTMLElement, axis: number) =>
  [...el.querySelectorAll(`.${Axis.selectors.axis}`)[axis]!.querySelectorAll("g.tick text")].map(
    (t) => t.textContent,
  );

describe("candlestick chart", () => {
  it("draws a candle for each complete period: hollow when it rose, filled when it fell", async () => {
    const { box } = stage();
    const chart = mountChart(box, CANDLESTICK, candlestickRenderer);
    await settle();
    const drawn = candles(box);
    // The day missing its high has no candle.
    expect(drawn.map((c) => c.kind)).toEqual(["key:up", "key:down", "key:up", "key:up"]);
    const [rise, fall] = drawn;
    expect(rise!.fill).toBe("transparent");
    expect(rise!.stroke).toBe("var(--color-chart-1)");
    expect(fall!.fill).toBe("var(--color-chart-2)");
    expect(fall!.stroke).toBe("none");
    // A body runs from the open to the close: the fall's top is the rise's close.
    expect(fall!.y).toBeCloseTo(rise!.y - 0.75, 1);
    // Every candle's wick is centred on its body and reaches past it.
    for (const c of drawn) {
      expect(c.wick.x).toBeCloseTo(c.x + c.width / 2, 1);
      expect(c.wick.high).toBeLessThanOrEqual(c.wick.top);
      expect(c.wick.low).toBeGreaterThanOrEqual(c.wick.bottom);
    }
    // Candles sit in the data's order, a step apart, the missing day's place kept.
    const centres = drawn.map((c) => c.wick.x);
    const step = centres[1]! - centres[0]!;
    expect(centres[2]! - centres[1]!).toBeCloseTo(step, 1);
    expect(centres[3]! - centres[2]!).toBeCloseTo(step * 2, 1);
    chart.destroy();
  });

  it("reads prices against each other, not against 0", async () => {
    const { box } = stage();
    const chart = mountChart(box, CANDLESTICK, candlestickRenderer);
    await settle();
    const values = tickText(box, 1).map(Number);
    expect(values[0]).toBeGreaterThan(0);
    // The lowest drawn low; the day with no candle (low 95) takes no part.
    expect(values[0]).toBeLessThanOrEqual(96);
    expect(values.at(-1)).toBeGreaterThanOrEqual(108);
    chart.destroy();
  });

  it("draws an unchanged period as a line a stroke thick, not as nothing", async () => {
    const { box } = stage();
    const chart = mountChart(box, CANDLESTICK, candlestickRenderer);
    await settle();
    const doji = candles(box)[2]!;
    // A hollow body's outline is drawn inside its box: 1.5px less the stroke, at least 0.5.
    expect(doji.height).toBe(0.5);
    expect(doji.wick.bottom - doji.wick.top).toBeCloseTo(1.5, 1);
    chart.destroy();
  });

  it("fills every body when there is no room for a hollow one", async () => {
    const { box } = stage(120);
    const data = Array.from({ length: 60 }, (_, i) => ({
      day: `Day ${i + 1}`,
      open: 100 + i,
      high: 103 + i,
      low: 99 + i,
      close: 102 + i,
    }));
    const chart = mountChart(box, { ...CANDLESTICK, data }, candlestickRenderer);
    await settle();
    const drawn = candles(box);
    expect(drawn).toHaveLength(60);
    expect(drawn[0]!.width).toBeLessThan(HOLLOW_MIN_WIDTH);
    expect(drawn.every((c) => c.fill === "var(--color-chart-1)")).toBe(true);
    chart.destroy();
  });

  it("writes whole ticks without cents, and keeps a format's own digits", async () => {
    const usd = { style: "currency", currency: "USD" } as const;
    expect(wholeTicks([180, 190, 200], usd)).toEqual({ ...usd, minimumFractionDigits: 0 });
    expect(wholeTicks([180, 182.5], usd)).toBe(usd);
    const fixed = { ...usd, maximumFractionDigits: 0 };
    expect(wholeTicks([180, 190], fixed)).toBe(fixed);
    const { box } = stage();
    const chart = mountChart(box, { ...CANDLESTICK, valueFormat: usd }, candlestickRenderer);
    await settle();
    expect(tickText(box, 1).every((t) => /^\$\d+$/.test(t!))).toBe(true);
    chart.destroy();
  });

  it("names every period on the axis while they fit, and every 2nd, 5th or 10th past that", () => {
    expect(candleTicks(5)).toEqual([0, 1, 2, 3, 4]);
    expect(candleTicks(8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(candleTicks(12)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(candleTicks(20)).toEqual([0, 5, 10, 15]);
    expect(candleTicks(60)).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it("hides a kind's candles but keeps the others in place, and steps through what is shown", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, CANDLESTICK, candlestickRenderer);
    await settle();
    const before = candles(box);
    press("Home");
    expect(live.textContent).toBe("Mar 2. Up: +3, Open: 100, High: 104, Low: 99, Close: 103");
    press("ArrowRight");
    expect(live.textContent).toBe("Mar 3. Down: -5, Open: 103, High: 105, Low: 97, Close: 98");
    expect(groups(box)[1]!.classList.contains("chart__mark--active")).toBe(true);
    chart.update({ ...CANDLESTICK, hidden: ["down"] });
    await settle();
    const after = candles(box);
    expect(after.map((c) => c.kind)).toEqual(["key:up", "key:up", "key:up"]);
    expect(after[1]!.x).toBe(before[2]!.x);
    press("End");
    expect(live.textContent).toBe("Mar 6. Up: +10, Open: 97, High: 108, Low: 96, Close: 107");
    chart.destroy();
  });

  it("names the kinds and values in the words given", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(
      box,
      {
        ...CANDLESTICK,
        valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
        labels: { up: "Gain", down: "Loss", open: "O", high: "H", low: "L", close: "C" },
      },
      candlestickRenderer,
    );
    await settle();
    press("ArrowRight");
    press("ArrowRight");
    expect(live.textContent).toBe("Mar 3. Loss: -$5, O: $103, H: $105, L: $97, C: $98");
    chart.destroy();
  });

  it("sets back the other kind for the legend entry picked", async () => {
    const { box } = stage();
    const figure = document.createElement("figure");
    box.parentElement!.before(figure);
    figure.append(box.parentElement!);
    const legend = figure.appendChild(document.createElement("button"));
    legend.className = "chart__legend-item";
    legend.dataset.series = "down";
    const chart = mountChart(box, CANDLESTICK, candlestickRenderer);
    await settle();
    legend.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    const muted = groups(box).map((g) => g.classList.contains("chart__mark--muted"));
    expect(muted).toEqual([true, false, true, true]);
    box.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(0);
    chart.destroy();
  });
});
