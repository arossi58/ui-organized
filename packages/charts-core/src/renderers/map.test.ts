// @vitest-environment jsdom
/**
 * Maps: our own Geo component, in a SingleContainer, through the same driver
 * every chart mounts with.
 *
 * The shapes are four 10° boxes, written by hand as TopoJSON. d3-geo's
 * projections are plain arithmetic, so jsdom draws them exactly; what jsdom
 * can't say is how a real map reads, which the browser check covers.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { Geo } from "../custom/geo.js";
import { mapRenderer, type MapChartSpec } from "./map.js";
import { worldCountries } from "../maps.js";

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

  it("draws a Mercator world as tall as the plot, with Antarctica cut at the foot", async () => {
    const { plot } = stage();
    const chart = mountChart(
      plot,
      { ...SPEC, topology: worldCountries, data: [], projection: "mercator" },
      mapRenderer,
    );
    await settle();
    const all = areas(plot).flatMap((p) => points(p.getAttribute("d")));
    const xs = all.map(([x]) => x);
    const ys = all.map(([, y]) => y);
    // Fitted to Antarctica's coast, the world was 248px wide in this 480px
    // plot. From 56°S to 84°N a Mercator world is 1.5 times as wide as tall,
    // so a 2:1 plot keeps a margin either side.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(WIDTH * 0.74);
    // Nothing is drawn past the plot.
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(SPEC.height);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(SPEC.height * 0.95);
    chart.destroy();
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

  it("reads out the area under the pointer", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, SPEC, mapRenderer);
    await settle();
    areaOf(plot, "Beta").dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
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

  it("turns a globe to its `center`, drawing only its near side", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, { ...SPEC, projection: "globe" }, mapRenderer);
    await settle();
    expect(areaOf(plot, "Alpha").getAttribute("d")).not.toBe("");
    expect(areaOf(plot, "Delta").getAttribute("d")).toBe("");
    chart.update({ ...SPEC, projection: "globe", center: [165, 0] });
    await settle();
    expect(areaOf(plot, "Alpha").getAttribute("d")).toBe("");
    expect(areaOf(plot, "Delta").getAttribute("d")).not.toBe("");
    chart.destroy();
  });

  it("turns a globe to face each step, so a step on its far side is drawn", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(
      plot,
      { ...SPEC, projection: "globe", data: [...DATA, { region: "D", visits: 5 }] },
      mapRenderer,
    );
    await settle();
    expect(areaOf(plot, "Delta").getAttribute("d")).toBe("");
    press("End");
    expect(live.textContent).toBe("Delta. Visits: 5");
    expect(areaOf(plot, "Delta").getAttribute("d")).not.toBe("");
    expect(areaOf(plot, "Alpha").getAttribute("d")).toBe("");
    chart.destroy();
  });

  it("turns a globe 15° for each Shift+arrow without stepping, and keeps it turned through an update", async () => {
    const { plot, live, press } = stage();
    const surface = plot.parentElement!.querySelector(".chart__focus")!;
    const turn = (key: string) =>
      surface.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey: true, bubbles: true }));
    const spec: MapChartSpec = { ...SPEC, projection: "globe" };
    const chart = mountChart(plot, spec, mapRenderer);
    await settle();
    const before = areaOf(plot, "Alpha").getAttribute("d");
    // Twelve turns east bring the far side, 180° away, to the front.
    for (let i = 0; i < 12; i++) turn("ArrowRight");
    expect(live.textContent).toBe("");
    expect(areaOf(plot, "Alpha").getAttribute("d")).toBe("");
    expect(areaOf(plot, "Delta").getAttribute("d")).not.toBe("");
    // New data keeps the reader's turn; a new centre resets it.
    chart.update({ ...spec, data: DATA.map((d) => ({ ...d, visits: d.visits + 1 })) });
    await settle();
    expect(areaOf(plot, "Delta").getAttribute("d")).not.toBe("");
    chart.update({ ...spec, center: [0, 0] });
    await settle();
    expect(areaOf(plot, "Alpha").getAttribute("d")).toBe(before);
    // A flat map takes Shift+arrows as plain arrows: a step.
    chart.update({ ...SPEC, projection: "equalEarth" });
    await settle();
    turn("ArrowRight");
    expect(live.textContent).toBe("Alpha. Visits: 10");
    press("Escape");
    chart.destroy();
  });

  it("colours values either side of 0 from the diverging scale, 0 at its middle", async () => {
    const { plot } = stage();
    const chart = mountChart(
      plot,
      {
        ...SPEC,
        data: [
          { region: "A", visits: -20 },
          { region: "B", visits: 0 },
          { region: "C", visits: 10 },
        ],
      },
      mapRenderer,
    );
    await settle();
    expect(areaOf(plot, "Alpha").style.fill).toContain("--color-chart-div-1,");
    expect(areaOf(plot, "Beta").style.fill).toContain("--color-chart-div-5,");
    expect(areaOf(plot, "Gamma").style.fill).toContain("--color-chart-div-7,");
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
    // The redraw lands after a frame and a draw of its own: waited for, not
    // timed, since a loaded runner can take longer than any fixed pause.
    await vi.waitFor(() => {
      expect(plot.querySelector("svg")).not.toBe(first);
      expect(plot.querySelectorAll(`.${S.root}`)).toHaveLength(1);
      expect(areas(plot)).toHaveLength(4);
    });
    chart.destroy();
  });
});

describe("map variants", () => {
  const CITIES = [
    { city: "Lagos", lon: 3.4, lat: 6.5, people: 16 },
    { city: "Cairo", lon: 31.2, lat: 30, people: 4 },
    { city: "Nowhere", lon: null, lat: 10, people: 9 },
    { city: "Lima", lon: -77, lat: -12, people: 1 },
  ];
  const BUBBLES: MapChartSpec = {
    ...SPEC,
    variant: "bubble",
    data: CITIES,
    index: "city",
    value: "people",
    valueLabel: "People",
  };
  const bubbles = (plot: Element) => [...plot.querySelectorAll<SVGCircleElement>(`.${S.point}`)];

  it("draws a bubble per placed row over the land, its area in proportion to its value", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, BUBBLES, mapRenderer);
    await settle();
    // The shapes are land: drawn, never read.
    expect(areas(plot).every((a) => a.classList.contains("chart__map-area--land"))).toBe(true);
    const radii = bubbles(plot).map((c) => Number(c.getAttribute("r")));
    // Largest first, so a small one is never under a large; a row with no
    // place is left off.
    expect(radii).toEqual([16, 8, 4]);
    chart.destroy();
  });

  it("steps through the bubbles in the rows' order, skipping a row with no place", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, BUBBLES, mapRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Lagos. People: 16");
    press("ArrowRight");
    press("ArrowRight");
    expect(live.textContent).toBe("Lima. People: 1");
    const active = plot.querySelector(".chart__mark--active");
    expect(active?.classList.contains(S.point)).toBe(true);
    chart.destroy();
  });

  const ROUTES: MapChartSpec = {
    ...SPEC,
    variant: "routes",
    data: [
      { from: "London", to: "New York", flights: 40 },
      { from: "London", to: "Atlantis", flights: 99 },
      { from: "New York", to: "Lima", flights: 10 },
    ],
    from: "from",
    to: "to",
    value: "flights",
    valueLabel: "Flights",
    places: { London: [-0.1, 51.5], "New York": [-74, 40.7], Lima: [-77, -12] },
  };

  it("draws a great-circle route between known places, and each place once", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, ROUTES, mapRenderer);
    await settle();
    const routes = [...plot.querySelectorAll<SVGPathElement>(`.${S.route}`)];
    expect(routes).toHaveLength(2);
    // Resampled along the great circle, not a straight two-point line.
    expect(points(routes[0]!.getAttribute("d")).length).toBeGreaterThan(2);
    expect(routes[0]!.style.strokeWidth).toBe("6px");
    expect(plot.querySelectorAll(`.${S.place}`)).toHaveLength(3);
    press("End");
    expect(live.textContent).toBe("New York → Lima. Flights: 10");
    chart.destroy();
  });

  it("draws an arrow per row, pointing its bearing, and reads its direction", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(
      plot,
      {
        ...SPEC,
        projection: "mercator",
        variant: "vectors",
        data: [
          { station: "East", lon: 5, lat: 5, bearing: 90, speed: 10 },
          { station: "North", lon: -5, lat: -5, bearing: 0, speed: 5 },
          { station: "Calm", lon: 0, lat: 0, bearing: null, speed: 0 },
        ],
        index: "station",
        direction: "bearing",
        value: "speed",
        valueLabel: "Speed",
      },
      mapRenderer,
    );
    await settle();
    const arrows = [...plot.querySelectorAll<SVGPathElement>(`.${S.vector}`)];
    expect(arrows).toHaveLength(2);
    const [tail, tip] = points(arrows[0]!.getAttribute("d"));
    // East: along x, to the right, 24px long at the largest speed.
    expect(tip![0] - tail![0]).toBeCloseTo(24, 0);
    expect(tip![1]).toBeCloseTo(tail![1], 0);
    const [north0, north1] = points(arrows[1]!.getAttribute("d"));
    // North: up the screen, half as long.
    expect(north1![1] - north0![1]).toBeCloseTo(-12, 0);
    press("ArrowRight");
    expect(live.textContent).toBe("East. Speed: 10, Direction: 90°");
    chart.destroy();
  });
});
