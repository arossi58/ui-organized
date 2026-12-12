// @vitest-environment jsdom
/**
 * The radial chart: our own Unovis component, in a SingleContainer, through
 * the same driver every chart mounts with.
 *
 * jsdom has no layout, so the plot box is given a width; the container reads
 * it as it would in a browser. That fixes the centre and the rim, which is
 * enough to check where a value lands. Where a readout sits, and how it all
 * looks, are the browser gates' to check.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { Radial } from "../custom/radial.js";
import { radialRenderer, type RadialChartSpec } from "./radial.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DATA = [
  { hour: "00", a: 2, b: 1 },
  { hour: "03", a: 4, b: 3 },
  { hour: "06", a: 8, b: 5 },
  { hour: "09", a: 10, b: 6 },
  { hour: "12", a: 6, b: 9 },
  { hour: "15", a: 0, b: 7 },
  { hour: "18", a: 5, b: 4 },
  { hour: "21", a: 3, b: 2 },
];
const SERIES = [
  { key: "a", label: "Alpha" },
  { key: "b", label: "Beta" },
];
const SPEC: RadialChartSpec = {
  kind: "radial",
  data: DATA,
  index: "hour",
  series: SERIES,
  height: 240,
};
const WIDTH = 480;

/** The frame's stage, as an adapter renders it: a legend, the plot, the focus surface and the live region. */
function stage() {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  for (const { key } of SERIES) {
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
const S = Radial.selectors;
const all = (plot: Element, cls: string) => [...plot.querySelectorAll(`.${cls}`)];
const keys = (els: Element[]) => els.map((el) => el.getAttribute("unovis-series-key"));
const muted = (plot: Element) => [...new Set(keys(all(plot, "chart__mark--muted")))];

describe("radial", () => {
  it("draws a spoke and a sector per row, a ring per tick, and a bar per series in each sector", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radialRenderer);
    await settle();
    expect(all(plot, S.spoke)).toHaveLength(8);
    expect(all(plot, S.sector)).toHaveLength(8);
    expect(all(plot, S.label).map((t) => t.textContent)).toEqual(DATA.map((d) => d.hour));
    // 0 to 10 in steps of 2, as a value axis over the same data would tick it;
    // at 240px tall, the default 12px labels fit on every other ring.
    expect(all(plot, S.tick).map((t) => t.textContent)).toEqual(["2", "6", "10"]);
    // A ring per tick, and one at the hole's edge the bars stand on.
    expect(all(plot, S.ring)).toHaveLength(6);
    const first = all(plot, S.sector)[0]!;
    const bars = [...first.querySelectorAll(`.${S.bar}`)];
    expect(keys(bars)).toEqual(["key:a", "key:b"]);
    expect(bars.map((b) => (b as SVGElement).style.fill)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
    ]);
    // Drawn round the dial's centre, not the plot's corner.
    expect(bars[0]!.getAttribute("transform")).toBe(`translate(${WIDTH / 2},${SPEC.height / 2})`);
    // Bars lie under the sector's hit area, which takes the pointer.
    expect(bars[1]!.nextElementSibling?.classList.contains(S.hit)).toBe(true);
    expect(all(plot, S.line)).toHaveLength(0);
    chart.destroy();
    expect(plot.querySelector("svg")).toBeNull();
  });

  it("draws a closed line per series for `line`, and a wash under it for `area`", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, variant: "line" }, radialRenderer);
    await settle();
    const lines = all(plot, S.line);
    expect(keys(lines)).toEqual(["key:a", "key:b"]);
    expect(lines[0]!.getAttribute("d")).toMatch(/Z$/);
    expect(lines.some((l) => l.classList.contains(S.area))).toBe(false);
    expect(all(plot, S.bar)).toHaveLength(0);
    // A point per series per sector, shown while its row is picked out.
    expect(all(plot, S.point)).toHaveLength(16);
    // 0 is the centre: no hole, so no ring for it.
    expect(all(plot, S.ring)).toHaveLength(5);
    chart.update({ ...SPEC, variant: "area" });
    await settle();
    expect(all(plot, S.line).every((l) => l.classList.contains(S.area))).toBe(true);
    chart.destroy();
  });

  it("puts the first row at the top and the largest value on the rim", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, variant: "line" }, radialRenderer);
    await settle();
    const cx = WIDTH / 2;
    const cy = SPEC.height / 2;
    const [top] = all(plot, S.spoke) as SVGLineElement[];
    expect(Number(top!.getAttribute("x2"))).toBeCloseTo(cx);
    const rim = cy - Number(top!.getAttribute("y2"));
    expect(rim).toBeGreaterThan(0);
    // Alpha's 10 is the fourth row, on the rim.
    const point = all(plot, S.sector)[3]!.querySelector(`[unovis-series-key="key:a"]`)!;
    const x = Number(point.getAttribute("cx"));
    const y = Number(point.getAttribute("cy"));
    expect(Math.hypot(x - cx, y - cy)).toBeCloseTo(rim, 0);
    chart.destroy();
  });

  it("reads out every series at the row under the pointer, through Unovis' Tooltip", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radialRenderer);
    await settle();
    const hit = all(plot, S.hit)[2]!;
    hit.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, composed: true }));
    const readout = plot.querySelector(".chart-readout");
    expect(readout?.querySelector(".chart-readout__title")?.textContent).toBe("06");
    expect(readout?.querySelectorAll(".chart-readout__row")).toHaveLength(2);
    expect(readout?.textContent).toContain("Alpha");
    expect(readout?.textContent).toContain("8");
    chart.destroy();
  });

  it("steps through the rows from the keyboard, picks out each sector, and clears on Escape", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, SPEC, radialRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("00. Alpha: 2, Beta: 1");
    press("End");
    expect(live.textContent).toBe("21. Alpha: 3, Beta: 2");
    const picked = all(plot, "chart__mark--active");
    expect(picked).toHaveLength(1);
    expect(picked[0]!.classList.contains(S.sector)).toBe(true);
    press("Escape");
    expect(all(plot, "chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("sets back the other series while the legend is on one", async () => {
    const { plot, hover } = stage();
    const chart = mountChart(plot, SPEC, radialRenderer);
    await settle();
    hover("b");
    expect(muted(plot)).toEqual(["key:a"]);
    // A's bar in each of the eight sectors.
    expect(all(plot, "chart__mark--muted")).toHaveLength(8);
    hover(null);
    expect(muted(plot)).toEqual([]);
    chart.destroy();
  });

  it("updates in place: a hidden series leaves, and the others keep their colours", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radialRenderer);
    await settle();
    const svg = plot.querySelector("svg");
    chart.update({ ...SPEC, hidden: ["a"] });
    await settle();
    expect(plot.querySelector("svg")).toBe(svg);
    const bars = all(plot, S.bar);
    expect(new Set(keys(bars))).toEqual(new Set(["key:b"]));
    expect((bars[0] as SVGElement).style.fill).toBe("var(--color-chart-2)");
    chart.destroy();
  });

  it("fixes the rim at `max`, and names every second row where all of them would crowd", async () => {
    const { plot } = stage();
    const hours = Array.from({ length: 48 }, (_, i) => ({ hour: `Hour ${i}`, a: i % 7 }));
    const chart = mountChart(
      plot,
      { ...SPEC, data: hours, series: [SERIES[0]!], max: 20 },
      radialRenderer,
    );
    await settle();
    expect(all(plot, S.tick).map((t) => t.textContent)).toEqual(["5", "10", "15", "20"]);
    expect(all(plot, S.sector)).toHaveLength(48);
    const named = all(plot, S.label).map((t) => t.textContent);
    expect(named.length).toBeLessThan(48);
    expect(named[0]).toBe("Hour 0");
    chart.destroy();
  });

  it("writes every second ring's value or fewer where the rings crowd, always the rim's", async () => {
    const { plot } = stage();
    const chart = mountChart(
      plot,
      { ...SPEC, data: DATA.map((d) => ({ ...d, a: d.a * 10 })), height: 120 },
      radialRenderer,
    );
    await settle();
    // 0 to 100 in steps of 20: five rings, and the hole's edge, every one drawn.
    expect(all(plot, S.ring)).toHaveLength(6);
    const written = all(plot, S.tick).map((t) => t.textContent);
    expect(written.length).toBeLessThan(5);
    expect(written.at(-1)).toBe("100");
    chart.destroy();
  });
});
