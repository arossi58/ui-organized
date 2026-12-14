// @vitest-environment jsdom
/**
 * The radar: our own Unovis component, in a SingleContainer, through the same
 * driver every chart mounts with.
 *
 * jsdom has no layout, so the plot box is given a width; the container reads
 * it as it would in a browser. That fixes the centre and the outer ring, which
 * is enough to check where a value lands. Where a readout sits, and how it all
 * looks, are the browser gates' to check.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { Radar } from "../custom/radar.js";
import { radarRenderer, type RadarChartSpec } from "./radar.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DATA = [
  { skill: "Speed", a: 3, b: 5 },
  { skill: "Reach", a: 4, b: 2 },
  { skill: "Power", a: 5, b: 1 },
  { skill: "Grip", a: 2, b: 4 },
  { skill: "Focus", a: 0, b: 3 },
];
const SERIES = [
  { key: "a", label: "Alpha" },
  { key: "b", label: "Beta" },
];
const SPEC: RadarChartSpec = {
  kind: "radar",
  data: DATA,
  index: "skill",
  series: SERIES,
  height: 200,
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
const S = Radar.selectors;
const all = (plot: Element, cls: string) => [...plot.querySelectorAll(`.${cls}`)];
/** A path's vertices, from the `M…L…Z` the radar writes. */
const vertices = (d: string | null) =>
  (d ?? "")
    .replace(/^M|Z$/g, "")
    .split("L")
    .map((p) => p.split(",").map(Number) as [number, number]);
const muted = (plot: Element) => [
  ...new Set(all(plot, "chart__mark--muted").map((el) => el.getAttribute("unovis-series-key"))),
];

describe("radar", () => {
  it("draws a spoke and a sector per row, a ring per tick, and a polygon per series", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    expect(all(plot, S.spoke)).toHaveLength(5);
    expect(all(plot, S.sector)).toHaveLength(5);
    expect(all(plot, S.label).map((t) => t.textContent)).toEqual([
      "Speed",
      "Reach",
      "Power",
      "Grip",
      "Focus",
    ]);
    // 0 to 5 in steps of 1, as a value axis over the same data would tick it;
    // 0 is the centre and gets no ring.
    expect(all(plot, S.tick).map((t) => t.textContent)).toEqual(["1", "2", "3", "4", "5"]);
    expect(all(plot, S.ring)).toHaveLength(5);
    const areas = all(plot, S.area);
    expect(areas.map((a) => a.getAttribute("unovis-series-key"))).toEqual(["key:a", "key:b"]);
    expect(areas.map((a) => (a as SVGElement).style.stroke)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
    ]);
    chart.destroy();
    expect(plot.querySelector("svg")).toBeNull();
  });

  it("puts the first spoke at the top, the largest value on the outer ring and 0 at the centre", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    const cx = WIDTH / 2;
    const cy = SPEC.height / 2;
    const [first] = all(plot, S.spoke) as SVGLineElement[];
    expect(Number(first!.getAttribute("x2"))).toBeCloseTo(cx);
    const rim = cy - Number(first!.getAttribute("y2"));
    expect(rim).toBeGreaterThan(0);
    // Alpha: Power (5) is the third spoke, Focus (0) the fifth.
    const alpha = vertices(all(plot, S.area)[0]!.getAttribute("d"));
    expect(alpha).toHaveLength(5);
    expect(Math.hypot(alpha[2]![0] - cx, alpha[2]![1] - cy)).toBeCloseTo(rim, 1);
    expect(alpha[4]).toEqual([cx, cy]);
    // Speed (3) on the top spoke, three fifths of the way out.
    expect(alpha[0]![0]).toBeCloseTo(cx);
    expect(cy - alpha[0]![1]).toBeCloseTo((rim * 3) / 5, 1);
    // The rings' values are painted over the polygons, and the outer ring's
    // hangs inside the rim, clear of the top spoke's label.
    const ticks = plot.querySelector(`.${S.ticks}`)!;
    expect(ticks.previousElementSibling?.classList.contains(S.areas)).toBe(true);
    const outer = all(plot, S.tick).at(-1)!;
    expect(outer.textContent).toBe("5");
    expect(Number(outer.getAttribute("y"))).toBeGreaterThan(cy - rim);
    chart.destroy();
  });

  it("reads out every series at the spoke under the pointer, through Unovis' Tooltip", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    const hit = all(plot, S.hit)[1]!;
    hit.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, composed: true }));
    const readout = plot.querySelector(".chart-readout");
    expect(readout?.querySelector(".chart-readout__title")?.textContent).toBe("Reach");
    expect(readout?.querySelectorAll(".chart-readout__row")).toHaveLength(2);
    expect(readout?.textContent).toContain("Alpha");
    expect(readout?.textContent).toContain("4");
    chart.destroy();
  });

  it("steps through the spokes from the keyboard, picks out each sector, and clears on Escape", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Speed. Alpha: 3, Beta: 5");
    press("End");
    expect(live.textContent).toBe("Focus. Alpha: 0, Beta: 3");
    const picked = all(plot, "chart__mark--active");
    expect(picked).toHaveLength(1);
    expect(picked[0]!.classList.contains(S.sector)).toBe(true);
    expect(picked[0]!.querySelectorAll(`.${S.point}`)).toHaveLength(2);
    press("Escape");
    expect(all(plot, "chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("sets back the other series, polygon and points, while the legend is on one", async () => {
    const { plot, hover } = stage();
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    hover("b");
    expect(muted(plot)).toEqual(["key:a"]);
    // A's polygon and its point in each of the five sectors.
    expect(all(plot, "chart__mark--muted")).toHaveLength(6);
    hover(null);
    expect(muted(plot)).toEqual([]);
    chart.destroy();
  });

  it("updates in place: a hidden series leaves, and the others keep their colours", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    const svg = plot.querySelector("svg");
    chart.update({ ...SPEC, hidden: ["a"] });
    await settle();
    expect(plot.querySelector("svg")).toBe(svg);
    const areas = all(plot, S.area);
    expect(areas.map((a) => a.getAttribute("unovis-series-key"))).toEqual(["key:b"]);
    expect((areas[0] as SVGElement).style.stroke).toBe("var(--color-chart-2)");
    chart.destroy();
  });

  it("fixes the outer ring at `max`", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, max: 10 }, radarRenderer);
    await settle();
    expect(all(plot, S.tick).map((t) => t.textContent)).toEqual(["2", "4", "6", "8", "10"]);
    chart.destroy();
  });

  it("redraws from scratch when the theme changes, leaving one plot", async () => {
    const theme = document.body.appendChild(document.createElement("div"));
    const plot = theme.appendChild(document.createElement("div"));
    Object.defineProperty(plot, "clientWidth", { configurable: true, value: WIDTH });
    const chart = mountChart(plot, SPEC, radarRenderer);
    await settle();
    const first = plot.querySelector("svg");
    // jsdom does not inherit custom properties, so the token is set on the plot
    // box itself; the watch hears about it through the ancestor's style.
    plot.style.setProperty("--spacing-space-02", "12px");
    theme.setAttribute("style", "--spacing-space-02: 12px");
    // Polled rather than read after one fixed wait: the redraw is scheduled on
    // a frame after the style change, and on a loaded CI runner 50ms caught it
    // with the new svg in place and its areas not yet drawn.
    await vi.waitFor(() => {
      expect(plot.querySelector("svg")).not.toBe(first);
      expect(plot.querySelectorAll("svg")).toHaveLength(1);
      expect(plot.querySelectorAll(`.${S.root}`)).toHaveLength(1);
      expect(all(plot, S.area)).toHaveLength(2);
    });
    chart.destroy();
  });
});
