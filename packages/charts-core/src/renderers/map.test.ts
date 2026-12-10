// @vitest-environment jsdom
/**
 * Maps: our own Geo component, in a SingleContainer, through the same driver
 * every chart mounts with.
 *
 * The shapes are four 10° boxes, written by hand as TopoJSON. d3-geo's
 * projections are plain arithmetic, so jsdom draws them exactly; what jsdom
 * can't say is how a real map reads, which the browser check covers.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { Geo } from "../custom/geo.js";
import { mapRenderer, type MapChartSpec } from "./map.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** A box from (west, south) to (east, north), clockwise, as d3-geo reads an outer ring. */
const box = (w: number, s: number, e: number, n: number) => [
  [w, s],
  [w, n],
  [e, n],
  [e, s],
  [w, s],
];
const TOPOLOGY = {
  type: "Topology",
  objects: {
    regions: {
      type: "GeometryCollection",
      geometries: [
        { type: "Polygon", id: "A", properties: { name: "Alpha" }, arcs: [[0]] },
        { type: "Polygon", id: "B", properties: { name: "Beta" }, arcs: [[1]] },
        { type: "Polygon", id: "C", properties: { name: "Gamma" }, arcs: [[2]] },
        // On the far side of the globe from the others.
        { type: "Polygon", id: "D", properties: { name: "Delta" }, arcs: [[3]] },
      ],
    },
  },
  arcs: [box(0, 0, 10, 10), box(10, 0, 20, 10), box(-10, -10, 0, 0), box(160, 0, 170, 10)],
};
const DATA = [
  { region: "A", visits: 10 },
  { region: "B", visits: 40 },
  { region: "C", visits: 25 },
];
const SPEC: MapChartSpec = {
  kind: "map",
  topology: TOPOLOGY,
  data: DATA,
  index: "region",
  value: "visits",
  valueLabel: "Visits",
  height: 240,
  locale: "en-US",
};
const WIDTH = 480;

/** The frame's stage, as an adapter renders it. */
function stage() {
  const figure = document.body.appendChild(document.createElement("figure"));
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
  return { plot, live, press };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
const S = Geo.selectors;
const areas = (plot: Element) => [...plot.querySelectorAll<SVGPathElement>(`.${S.area}`)];
const areaOf = (plot: Element, name: string) =>
  areas(plot).find(
    (p) => (p as unknown as { __data__: { label: string } }).__data__.label === name,
  )!;
/** Every x and y a path visits. */
const points = (d: string | null) =>
  [...(d ?? "").matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m): [number, number] => [
    Number(m[1]),
    Number(m[2]),
  ]);

describe("map", () => {
  it("draws a path per shape, with the sphere's edge and a graticule on a world projection", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    expect(areas(plot)).toHaveLength(4);
    expect(plot.querySelectorAll(`.${S.sphere}`)).toHaveLength(1);
    expect(plot.querySelectorAll(`.${S.graticule}`)).toHaveLength(1);
    chart.update({ ...SPEC, graticule: false });
    await settle();
    expect(plot.querySelectorAll(`.${S.sphere}`)).toHaveLength(1);
    expect(plot.querySelectorAll(`.${S.graticule}`)).toHaveLength(0);
    chart.destroy();
    expect(plot.querySelector("svg")).toBeNull();
  });

  it("fits the shapes to the plot, and Mercator to the shapes alone", async () => {
    for (const projection of ["equalEarth", "mercator"] as const) {
      const { plot } = stage();
      const chart = mountChart(plot, { ...SPEC, projection }, mapRenderer);
      await settle();
      const all = areas(plot).flatMap((p) => points(p.getAttribute("d")));
      expect(all.length).toBeGreaterThan(0);
      for (const [x, y] of all) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(WIDTH);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(SPEC.height);
      }
      if (projection === "mercator") {
        // Fitted to the shapes, they span the plot's width; and no sphere.
        const xs = all.map(([x]) => x);
        expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(WIDTH * 0.9);
        expect(plot.querySelector(`.${S.sphere}`)).toBeNull();
      }
      chart.destroy();
    }
  });

  it("fills each area by its value, in steps of the sequential scale, and leaves the rest", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    const fill = (name: string) => areaOf(plot, name).style.fill;
    expect(fill("Alpha")).toContain("--color-chart-seq-1,");
    expect(fill("Beta")).toContain("--color-chart-seq-7,");
    // 25 is halfway from 10 to 40: the fourth of seven steps.
    expect(fill("Gamma")).toContain("--color-chart-seq-4,");
    // Its fallback, for a theme without the scale.
    expect(fill("Beta")).toContain("color-mix(in oklab, var(--color-chart-1) 100%");
    expect(fill("Delta")).toBe("");
    chart.destroy();
  });

  it("scales over the areas it draws: a row naming no shape is left out", async () => {
    const { plot } = stage();
    const chart = mountChart(
      plot,
      { ...SPEC, data: [...DATA, { region: "Nowhere", visits: 900 }] },
      mapRenderer,
    );
    await settle();
    expect(areaOf(plot, "Beta").style.fill).toContain("--color-chart-seq-7,");
    chart.destroy();
  });

  it("reads an area's first row, steps only past areas with values, and gives one value throughout the middle step", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(
      plot,
      {
        ...SPEC,
        data: [
          { region: "A", visits: 10 },
          { region: "A", visits: 99 },
          { region: "B", visits: 10 },
          { region: "D", visits: null },
        ],
      },
      mapRenderer,
    );
    await settle();
    expect(areaOf(plot, "Alpha").style.fill).toContain("--color-chart-seq-4,");
    expect(areaOf(plot, "Beta").style.fill).toContain("--color-chart-seq-4,");
    expect(areaOf(plot, "Delta").style.fill).toBe("");
    press("End");
    expect(live.textContent).toBe("Beta. Visits: 10");
    chart.destroy();
  });

  it("matches rows to shapes by a property when told to", async () => {
    const { plot } = stage();
    const chart = mountChart(
      plot,
      {
        ...SPEC,
        data: DATA.map((d, i) => ({ ...d, region: ["Alpha", "Beta", "Gamma"][i] })),
        match: "name",
      },
      mapRenderer,
    );
    await settle();
    expect(areaOf(plot, "Beta").style.fill).toContain("--color-chart-seq-7,");
    chart.destroy();
  });

  it("reads out the area under the pointer, through Unovis' Tooltip", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    areaOf(plot, "Beta").dispatchEvent(
      new MouseEvent("mousemove", { bubbles: true, composed: true }),
    );
    const readout = plot.querySelector(".chart-readout");
    expect(readout?.querySelector(".chart-readout__title")?.textContent).toBe("Beta");
    expect(readout?.textContent).toContain("Visits");
    expect(readout?.textContent).toContain("40");
    chart.destroy();
  });

  it("steps through the areas with data, in the rows' order, and clears on Escape", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Alpha. Visits: 10");
    press("End");
    expect(live.textContent).toBe("Gamma. Visits: 25");
    const active = [...plot.querySelectorAll(".chart__mark--active")];
    expect(active).toEqual([areaOf(plot, "Gamma")]);
    press("Escape");
    expect(plot.querySelectorAll(".chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("turns a globe with `rotate`, drawing only its near side", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, projection: "orthographic" }, mapRenderer);
    await settle();
    expect(areaOf(plot, "Alpha").getAttribute("d")).not.toBe("");
    expect(areaOf(plot, "Delta").getAttribute("d")).toBe("");
    chart.update({ ...SPEC, projection: "orthographic", rotate: [-165, 0] });
    await settle();
    expect(areaOf(plot, "Alpha").getAttribute("d")).toBe("");
    expect(areaOf(plot, "Delta").getAttribute("d")).not.toBe("");
    chart.destroy();
  });

  it("updates in place: new values recolour the same map", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    const svg = plot.querySelector("svg");
    chart.update({ ...SPEC, data: DATA.map((d) => ({ ...d, visits: 50 - d.visits })) });
    await settle();
    expect(plot.querySelector("svg")).toBe(svg);
    expect(areaOf(plot, "Alpha").style.fill).toContain("--color-chart-seq-7,");
    expect(areaOf(plot, "Beta").style.fill).toContain("--color-chart-seq-1,");
    chart.destroy();
  });

  it("redraws from scratch when the theme changes, leaving one map", async () => {
    const theme = document.body.appendChild(document.createElement("div"));
    const plot = theme.appendChild(document.createElement("div"));
    Object.defineProperty(plot, "clientWidth", { configurable: true, value: WIDTH });
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    const first = plot.querySelector("svg");
    plot.style.setProperty("--spacing-space-02", "12px");
    theme.setAttribute("style", "--spacing-space-02: 12px");
    await settle();
    expect(plot.querySelector("svg")).not.toBe(first);
    expect(plot.querySelectorAll(`.${S.root}`)).toHaveLength(1);
    expect(areas(plot)).toHaveLength(4);
    chart.destroy();
  });
});
