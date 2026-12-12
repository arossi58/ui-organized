// @vitest-environment jsdom
/**
 * The Sankey chart, in jsdom: the nodes and flows Unovis draws from the rows,
 * their colours, the flows left out, the same layout every time, and the
 * keyboard's steps through the flows.
 *
 * jsdom lays nothing out, but Unovis still runs d3-sankey on the plot's size,
 * so each node's place is read off its transform. Which flow the pointer
 * reads needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { sankeyLayout, sankeyRenderer, type SankeyChartSpec } from "./sankey.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** A month's visits: where they came from, and where they went. */
const VISITS = [
  { from: "Search", to: "Product page", visits: 600 },
  { from: "Search", to: "Blog", visits: 200 },
  { from: "Social", to: "Blog", visits: 300 },
  { from: "Social", to: "Product page", visits: 100 },
  { from: "Product page", to: "Checkout", visits: 400 },
  { from: "Blog", to: "Product page", visits: 150 },
];

const SANKEY: SankeyChartSpec = {
  kind: "sankey",
  data: VISITS,
  source: "from",
  target: "to",
  value: "visits",
  valueLabel: "Visits",
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it, with a plot box `width` px wide. */
function stage(width = 600) {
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

const nodes = (el: HTMLElement) => [...el.querySelectorAll(".chart__sankey-node")];
const links = (el: HTMLElement) => [...el.querySelectorAll(".chart__sankey-link")];
/** Each node's name, fill and place. */
const drawnNodes = (el: HTMLElement) =>
  nodes(el).map((g) => {
    const rect = g.querySelector('rect[class*="-node"]:not([class*="selection"])')!;
    const [, x, y] = /translate\((-?[\d.]+),\s*(-?[\d.]+)\)/.exec(g.getAttribute("transform")!)!;
    return {
      name: g.querySelector('text[class*="-label"]')?.textContent,
      fill: (rect as SVGElement).style.fill,
      x: Number(x),
      y: Number(y),
      height: Number(rect.getAttribute("height")),
    };
  });
const linkFills = (el: HTMLElement) =>
  links(el).map((g) => (g.querySelector("path") as SVGPathElement).style.fill);

describe("sankey layout", () => {
  it("names a node for every end, in the order the rows first name it, each its own slot", () => {
    const { nodes: named, flows } = sankeyLayout(VISITS, "from", "to", "visits");
    expect(named.map((n) => n.name)).toEqual([
      "Search",
      "Product page",
      "Blog",
      "Social",
      "Checkout",
    ]);
    expect(named.map((n) => n.colorVar)).toEqual(
      [1, 2, 3, 4, 5].map((i) => `var(--color-chart-${i})`),
    );
    expect(flows).toHaveLength(6);
    const page = named.find((n) => n.name === "Product page")!;
    expect(page.in).toBe(850);
    expect(page.out).toBe(400);
  });

  it("leaves out a flow with no end, no amount, one end twice, or that closes a loop", () => {
    const { flows } = sankeyLayout(
      [
        { from: "A", to: "B", v: 10 },
        { from: "A", to: null, v: 5 },
        { from: "B", to: "C", v: 0 },
        { from: "B", to: "C", v: -3 },
        { from: "C", to: "C", v: 4 },
        { from: "B", to: "C", v: 6 },
        // C reaches A through B: a loop.
        { from: "C", to: "A", v: 2 },
        { from: "A", to: "C", v: null },
      ],
      "from",
      "to",
      "v",
    );
    expect(flows.map((f) => [f.source, f.target, f.value, f.row])).toEqual([
      ["A", "B", 10, 0],
      ["B", "C", 6, 5],
    ]);
  });
});

describe("sankey chart", () => {
  it("draws a node per name and a flow per row, each flow in its source's colour", async () => {
    const warn = vi.spyOn(console, "warn");
    const { box } = stage();
    const chart = mountChart(box, SANKEY, sankeyRenderer);
    await settle();
    expect(nodes(box)).toHaveLength(5);
    expect(links(box)).toHaveLength(6);
    const fills = new Map(drawnNodes(box).map((n) => [n.name, n.fill]));
    expect(fills.get("Search")).toBe("var(--color-chart-1)");
    expect(fills.get("Checkout")).toBe("var(--color-chart-5)");
    // Each flow is its source's colour.
    expect(linkFills(box)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-1)",
      "var(--color-chart-4)",
      "var(--color-chart-4)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
    // Sources on the left, Checkout, which only takes, on the right.
    const at = new Map(drawnNodes(box).map((n) => [n.name, n.x]));
    expect(at.get("Search")).toBe(at.get("Social"));
    expect(at.get("Checkout")).toBeGreaterThan(at.get("Product page")!);
    expect(at.get("Product page")).toBeGreaterThan(at.get("Blog")!);
    // Unovis has nothing to warn about: every flow it is given can be drawn.
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    chart.destroy();
  });

  it("lays out the same nodes in the same places every time", async () => {
    const first = stage();
    const a = mountChart(first.box, SANKEY, sankeyRenderer);
    await settle();
    const second = stage();
    const b = mountChart(second.box, { ...SANKEY, data: [...VISITS] }, sankeyRenderer);
    await settle();
    expect(drawnNodes(second.box)).toEqual(drawnNodes(first.box));
    a.destroy();
    b.destroy();
  });

  it("orders each column by `nodeOrder`", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...SANKEY, nodeOrder: ["Social", "Search"] }, sankeyRenderer);
    await settle();
    let at = new Map(drawnNodes(box).map((n) => [n.name, n.y]));
    expect(at.get("Social")).toBeLessThan(at.get("Search")!);
    chart.update({ ...SANKEY, nodeOrder: ["Search", "Social"] });
    await settle();
    at = new Map(drawnNodes(box).map((n) => [n.name, n.y]));
    expect(at.get("Search")).toBeLessThan(at.get("Social")!);
    chart.destroy();
  });

  it("steps through the flows in the table's order, picking each out", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, SANKEY, sankeyRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("Search → Product page. Visits: 600");
    expect(links(box)[0]!.classList.contains("chart__mark--active")).toBe(true);
    press("ArrowRight");
    expect(live.textContent).toBe("Search → Blog. Visits: 200");
    press("End");
    expect(live.textContent).toBe("Blog → Product page. Visits: 150");
    expect(box.querySelectorAll(".chart__mark--active")).toHaveLength(1);
    chart.destroy();
  });

  it("reads a node's totals in and out, and a flow's value, under the pointer", async () => {
    const { box } = stage();
    const chart = mountChart(box, SANKEY, sankeyRenderer);
    await settle();
    const page = nodes(box).find(
      (g) => g.querySelector('text[class*="-label"]')?.textContent === "Product page",
    )!;
    page
      .querySelector('rect[class*="-node"]:not([class*="selection"])')!
      .dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    const readout = box.querySelector(".chart-readout");
    expect(readout?.textContent).toContain("Product page");
    expect(readout?.textContent).toContain("850In");
    expect(readout?.textContent).toContain("400Out");
    links(box)[2]!
      .querySelector("path")!
      .dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    expect(box.querySelector(".chart-readout")?.textContent).toBe("Social → Blog300Visits");
    chart.destroy();
  });

  it("names a node's totals as asked", async () => {
    const { box } = stage();
    const chart = mountChart(
      box,
      { ...SANKEY, labels: { in: "Arrived", out: "Left" } },
      sankeyRenderer,
    );
    await settle();
    const search = nodes(box)[0]!;
    search
      .querySelector('rect[class*="-node"]:not([class*="selection"])')!
      .dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    expect(box.querySelector(".chart-readout")?.textContent).toMatch(/Left$/);
    chart.destroy();
  });
});
