// @vitest-environment jsdom
/**
 * The donut's shapes, in jsdom: a ring or a pie, a whole turn or the top half.
 *
 * jsdom lays nothing out, but Unovis still runs its arc layout on the plot's
 * size, so each slice's angles and radii can be read off the datum d3 bound
 * to it, and where the ring sits off its group's transform.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Donut } from "@unovis/ts/components/donut";

import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { boundDatum } from "./mark-state.js";
import type { DonutChartSpec } from "./donut.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DONUT: DonutChartSpec = {
  kind: "donut",
  data: [
    { channel: "Search", visits: 50 },
    { channel: "Direct", visits: 30 },
    { channel: "Social", visits: 20 },
  ],
  index: "channel",
  value: "visits",
  height: 200,
  centerValue: "100",
  centerLabel: "Visits",
  locale: "en-US",
};

interface Arc {
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it, with a plot box `width` wide. */
function stage(width = 480) {
  const root = document.body.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const box = root.appendChild(document.createElement("div"));
  box.className = "chart__plot";
  // jsdom lays nothing out; Unovis sizes the plot from this.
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
const plot = (width?: number) => stage(width).box;

const slices = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${Donut.selectors.segment}`)].map((s) => boundDatum(s) as Arc);
/** Where the ring's centre sits in the plot: the arcs' group's translate. */
const centre = (el: HTMLElement) => {
  const transform = el
    .querySelector(`.${Donut.selectors.segment}`)!
    .parentElement!.getAttribute("transform")!;
  const [, x, y] = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(transform)!;
  return { x: Number(x), y: Number(y) };
};
const centreText = (el: HTMLElement) =>
  [Donut.selectors.centralLabel, Donut.selectors.centralSubLabel].map(
    (c) => el.querySelector(`.${c}`)?.textContent ?? "",
  );

describe("donut shapes", () => {
  it("draws a ring 24px thick round the whole turn, with the total in its hole", async () => {
    const el = plot();
    const chart = mountChart(el, DONUT);
    await settle();
    const arcs = slices(el);
    expect(arcs).toHaveLength(3);
    // 200px tall, so a 100px radius, and a 24px ring.
    for (const arc of arcs) expect([arc.innerRadius, arc.outerRadius]).toEqual([76, 100]);
    expect(Math.min(...arcs.map((a) => a.startAngle))).toBeCloseTo(0, 5);
    expect(Math.max(...arcs.map((a) => a.endAngle))).toBeCloseTo(2 * Math.PI, 5);
    expect(centre(el)).toEqual({ x: 240, y: 100 });
    expect(centreText(el)).toEqual(["100", "Visits"]);
    chart.destroy();
  });

  it("draws a pie as wedges to the centre, with no text where a hole would be", async () => {
    const el = plot();
    const chart = mountChart(el, { ...DONUT, shape: "pie" });
    await settle();
    for (const arc of slices(el)) expect([arc.innerRadius, arc.outerRadius]).toEqual([0, 100]);
    expect(centreText(el)).toEqual(["", ""]);
    chart.destroy();
  });

  it("draws a half donut across the top half, twice the radius, flat side on the plot's foot", async () => {
    const el = plot();
    const chart = mountChart(el, { ...DONUT, angle: "half" });
    await settle();
    const arcs = slices(el);
    expect(Math.min(...arcs.map((a) => a.startAngle))).toBeCloseTo(-Math.PI / 2, 5);
    expect(Math.max(...arcs.map((a) => a.endAngle))).toBeCloseTo(Math.PI / 2, 5);
    // The same 200px fits a radius of 200 when only the top half is drawn.
    for (const arc of arcs) expect([arc.innerRadius, arc.outerRadius]).toEqual([176, 200]);
    expect(centre(el)).toEqual({ x: 240, y: 200 });
    expect(centreText(el)).toEqual(["100", "Visits"]);
    chart.destroy();
  });

  it("draws a half pie, and keeps the slices' order and share in either", async () => {
    const el = plot();
    const chart = mountChart(el, { ...DONUT, shape: "pie", angle: "half" });
    await settle();
    const arcs = slices(el).sort((a, b) => a.startAngle - b.startAngle);
    for (const arc of arcs) expect(arc.innerRadius).toBe(0);
    // Search's half of the visits takes half the sweep, pads aside.
    const sweep = (a: Arc) => a.endAngle - a.startAngle;
    expect(sweep(arcs[0]!) / Math.PI).toBeCloseTo(0.5, 1);
    chart.destroy();
  });

  it("changes shape in place, keeping the same mount", async () => {
    const el = plot();
    const chart = mountChart(el, DONUT);
    await settle();
    const svg = el.querySelector("svg");
    chart.update({ ...DONUT, shape: "pie", angle: "half" });
    await settle();
    expect(el.querySelector("svg")).toBe(svg);
    expect(slices(el).every((a) => a.innerRadius === 0)).toBe(true);
    expect(centre(el).y).toBe(200);
    chart.update(DONUT);
    await settle();
    expect(slices(el).every((a) => a.innerRadius === 76)).toBe(true);
    expect(centre(el).y).toBe(100);
    chart.destroy();
  });

  it("steps through a half pie's slices from the keyboard, as a donut's", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...DONUT, shape: "pie", angle: "half" });
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Search, 50%: 50");
    press("End");
    expect(live.textContent).toBe("Social, 20%: 20");
    chart.destroy();
  });
});
