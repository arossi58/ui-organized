// @vitest-environment jsdom
/**
 * The gauge: Unovis' RadialBar, as GaugeRings, through the same driver every
 * chart mounts with.
 *
 * jsdom has no layout, so the plot box is given a width; the container reads
 * it as it would in a browser. Where a readout sits, and how it all looks, are
 * the browser gates' to check.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { GAUGE_CLASS } from "../custom/gauge.js";
import { gaugeCategories, gaugeRenderer, type GaugeChartSpec } from "./gauge.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const RINGS = [
  { goal: "Move", done: 420, target: 600 },
  { goal: "Exercise", done: 30, target: 30 },
  { goal: "Stand", done: 9, target: 12 },
];
const SPEC: GaugeChartSpec = {
  kind: "gauge",
  data: RINGS,
  index: "goal",
  value: "done",
  max: "target",
  shape: "ring",
  height: 240,
};
const ONE: GaugeChartSpec = {
  kind: "gauge",
  data: [{ name: "Storage", used: 72 }],
  index: "name",
  value: "used",
  height: 200,
};
const WIDTH = 480;

function stage() {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  for (const { goal } of RINGS) {
    const button = legend.appendChild(document.createElement("button"));
    button.className = "chart__legend-item";
    button.dataset.series = goal;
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
const all = (plot: Element, cls: string) => [...plot.querySelectorAll(`.${cls}`)];
const keys = (els: Element[]) => els.map((el) => el.getAttribute("unovis-series-key"));

describe("gaugeCategories", () => {
  it("reads each ring's maximum from its field, a number for all, or 100", () => {
    const own = gaugeCategories(RINGS, "goal", "done", "target");
    expect(own.map((c) => [c.max, c.share])).toEqual([
      [600, 0.7],
      [30, 1],
      [12, 0.75],
    ]);
    expect(own.map((c) => c.colorVar)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
    expect(gaugeCategories(RINGS, "goal", "done", 1000)[0]!.max).toBe(1000);
    expect(gaugeCategories(RINGS, "goal", "done")[2]!.max).toBe(100);
    // A row with no maximum, or one of 0, falls back to 100.
    expect(
      gaugeCategories([{ goal: "x", done: 5, target: 0 }], "goal", "done", "target")[0]!.max,
    ).toBe(100);
    expect(gaugeCategories([{ goal: "x", done: null }], "goal", "done")[0]!.share).toBeNull();
  });
});

describe("gauge", () => {
  it("draws a ring over a track per row, tagged with our classes and its key", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, gaugeRenderer);
    await settle();
    const rings = all(plot, GAUGE_CLASS.ring);
    expect(keys(rings)).toEqual(["key:Move", "key:Exercise", "key:Stand"]);
    expect(rings.map((r) => (r as SVGElement).style.fill)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
    expect(all(plot, GAUGE_CLASS.track)).toHaveLength(3);
    chart.destroy();
    expect(plot.querySelector("svg")).toBeNull();
  });

  it("names a single gauge in the middle with its value and its label", async () => {
    const { plot } = stage();
    const chart = mountChart(
      plot,
      { ...ONE, valueFormat: { style: "unit", unit: "gigabyte" } },
      gaugeRenderer,
    );
    await settle();
    const text = [...plot.querySelectorAll("text")].map((t) => t.textContent).filter(Boolean);
    expect(text).toEqual(["72 GB", "Storage"]);
    chart.update({ ...ONE, centerValue: "72%", centerLabel: "Used" });
    await settle();
    expect([...plot.querySelectorAll("text")].map((t) => t.textContent).filter(Boolean)).toEqual([
      "72%",
      "Used",
    ]);
    chart.destroy();
  });

  it("leaves the middle empty when several rings share it", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, gaugeRenderer);
    await settle();
    expect([...plot.querySelectorAll("text")].map((t) => t.textContent).filter(Boolean)).toEqual(
      [],
    );
    chart.destroy();
  });

  it("reads out a ring's value, maximum and share, from the ring or its track", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, gaugeRenderer);
    await settle();
    all(plot, GAUGE_CLASS.track)[2]!.dispatchEvent(
      new MouseEvent("mousemove", { bubbles: true, composed: true }),
    );
    const readout = plot.querySelector(".chart-readout");
    expect(readout?.querySelector(".chart-readout__title")?.textContent).toBe("Stand");
    expect(
      [...readout!.querySelectorAll(".chart-readout__value")].map((v) => v.textContent),
    ).toEqual(["9", "12", "75%"]);
    chart.destroy();
  });

  it("steps through the rings from the keyboard, picks out each, and clears on Escape", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, SPEC, gaugeRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Move. done: 420, Max: 600, Share: 70%");
    press("End");
    expect(live.textContent).toBe("Stand. done: 9, Max: 12, Share: 75%");
    const picked = all(plot, "chart__mark--active");
    expect(keys(picked)).toEqual(["key:Stand"]);
    press("Escape");
    expect(all(plot, "chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("sets back the other rings while the legend is on one", async () => {
    const { plot, hover } = stage();
    const chart = mountChart(plot, SPEC, gaugeRenderer);
    await settle();
    hover("Exercise");
    expect(keys(all(plot, "chart__mark--muted"))).toEqual(["key:Move", "key:Stand"]);
    hover(null);
    expect(all(plot, "chart__mark--muted")).toHaveLength(0);
    chart.destroy();
  });

  it("updates in place: a hidden ring leaves, and the others keep their colours", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, gaugeRenderer);
    await settle();
    const svg = plot.querySelector("svg");
    chart.update({ ...SPEC, hidden: ["Move"] });
    await settle();
    expect(plot.querySelector("svg")).toBe(svg);
    const rings = all(plot, GAUGE_CLASS.ring);
    expect(keys(rings)).toEqual(["key:Exercise", "key:Stand"]);
    expect((rings[0] as SVGElement).style.fill).toBe("var(--color-chart-2)");
    chart.destroy();
  });
});
