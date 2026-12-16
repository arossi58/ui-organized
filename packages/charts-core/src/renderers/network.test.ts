// @vitest-environment jsdom
/**
 * The network chart, in jsdom: the layout d3-force gives the nodes, the same
 * every time; the nodes and links drawn, coloured by group; the names that
 * fit; hiding a group; and the keyboard's steps through the nodes.
 *
 * Which node the pointer reads needs real layout, so the browser tests cover
 * it (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { placeNetwork, type NetworkNode } from "../custom/network.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { networkLayout, networkRenderer, type NetworkChartSpec } from "./network.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** Who works with whom on a design system: two teams and the docs. */
const PEOPLE = [
  { name: "Vinny", team: "Design" },
  { name: "Tony", team: "Design" },
  { name: "Carmela", team: "Engineering" },
  { name: "Paulie", team: "Engineering" },
  { name: "Silvio", team: "Engineering" },
  { name: "Meadow", team: "Docs" },
];
const WORKS_WITH = [
  { from: "Vinny", to: "Tony", reviews: 12 },
  { from: "Vinny", to: "Carmela", reviews: 5 },
  { from: "Tony", to: "Paulie", reviews: 3 },
  { from: "Carmela", to: "Paulie", reviews: 9 },
  { from: "Carmela", to: "Silvio", reviews: 7 },
  { from: "Silvio", to: "Meadow", reviews: 2 },
];

const NETWORK: NetworkChartSpec = {
  kind: "network",
  data: PEOPLE,
  links: WORKS_WITH,
  index: "name",
  group: "team",
  source: "from",
  target: "to",
  value: "reviews",
  groupLabel: "Team",
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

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

const drawn = (el: HTMLElement) =>
  [...el.querySelectorAll(".chart__network-node")].map((g) => {
    const [, x, y] = /translate\((-?[\d.]+),\s*(-?[\d.]+)\)/.exec(g.getAttribute("transform")!)!;
    return {
      text: g.querySelector(".chart__network-label")!.textContent,
      fill: (g.querySelector(".chart__network-dot") as SVGElement).style.fill,
      x: Number(x),
      y: Number(y),
    };
  });

describe("network layout", () => {
  it("names each node once, joins only nodes it has, once a pair, and counts each node's links", () => {
    const layout = networkLayout(
      [...PEOPLE, { name: "Vinny", team: "Docs" }, { team: "Docs" }],
      [
        ...WORKS_WITH,
        { from: "Vinny", to: "Zed" },
        { from: "Meadow", to: "Meadow" },
        { from: "Tony", to: "Vinny", reviews: 1 },
      ],
      { index: "name", source: "from", target: "to", value: "reviews" },
    );
    expect(layout.nodes.map((n) => n.id)).toEqual([
      "Vinny",
      "Tony",
      "Carmela",
      "Paulie",
      "Silvio",
      "Meadow",
    ]);
    expect(layout.links).toHaveLength(6);
    expect(layout.nodes.map((n) => n.degree)).toEqual([2, 2, 3, 2, 2, 1]);
  });

  it("comes out the same for the same rows, wherever they come from", () => {
    const fields = { index: "name", source: "from", target: "to" };
    const a = networkLayout(PEOPLE, WORKS_WITH, fields);
    const b = networkLayout([...PEOPLE], [...WORKS_WITH], fields);
    expect(b).not.toBe(a);
    expect(b.nodes).toEqual(a.nodes);
    // And once per rows: the same arrays give the same layout back.
    expect(networkLayout(PEOPLE, WORKS_WITH, fields)).toBe(a);
  });

  it("keeps linked nodes closer than unlinked ones", () => {
    const { nodes } = networkLayout(PEOPLE, WORKS_WITH, {
      index: "name",
      source: "from",
      target: "to",
    });
    const at = new Map(nodes.map((n) => [n.id, n]));
    const apart = (a: string, b: string) =>
      Math.hypot(at.get(a)!.x - at.get(b)!.x, at.get(a)!.y - at.get(b)!.y);
    expect(apart("Silvio", "Meadow")).toBeLessThan(apart("Vinny", "Meadow"));
  });

  it("names nodes where they fit, best linked first, and leaves out the rest", () => {
    const node = (id: string, x: number, degree: number, step: number): NetworkNode => ({
      id,
      step,
      colorVar: "red",
      degree,
      x,
      y: 0,
    });
    // Three nodes on a line: the middle one is named first, to its right, and
    // its name takes the room the right one's would need on its left; the
    // right one has none on its right, at the plot's edge.
    const nodes = [node("Left", 0, 1, 0), node("Middle", 1, 2, 1), node("Right", 2, 1, 2)];
    const placed = placeNetwork(nodes, { x0: 0, y0: 0, x1: 2, y1: 0 }, 200, 40, {
      labelSize: 10,
      gap: 4,
      radius: 5,
      measure: (t) => t.length * 10,
    });
    const text = new Map(placed.map((p) => [p.node.id, p]));
    expect(text.get("Middle")!.text).toBe("Middle");
    expect(text.get("Middle")!.side).toBe("right");
    expect(text.get("Left")!.text).toBe("Left");
    expect(text.get("Left")!.side).toBe("right");
    expect(text.get("Right")!.text).toBe("");
  });

  it("names a node on the plot's right edge on its outer side, clear of its links", () => {
    const node = (id: string, x: number, y: number, step: number): NetworkNode => ({
      id,
      step,
      colorVar: "red",
      degree: 1,
      x,
      y,
    });
    // A hub on the left, linked to three nodes on the right edge.
    const hub = { ...node("Hub", 0, 1, 0), degree: 3 };
    const right = [node("North", 2, 0, 1), node("Middle", 2, 1, 2), node("South", 2, 2, 3)];
    const nodes = [hub, ...right];
    const links = right.map((r) => [hub, r] as const);
    const measure = (t: string) => t.length * 7;
    const placed = placeNetwork(nodes, { x0: 0, y0: 0, x1: 2, y1: 2 }, 300, 200, {
      labelSize: 10,
      gap: 4,
      radius: 5,
      measure,
      links,
    });
    const at = new Map(placed.map((p) => [p.node.id, p]));
    for (const r of right) {
      const p = at.get(r.id)!;
      expect(p.text).toBe(r.id);
      expect(p.side).toBe("right");
      // The name fits inside the plot.
      expect(p.x + 5 + 4 + measure(r.id)).toBeLessThanOrEqual(300);
    }
    expect(at.get("Hub")!.side).toBe("left");
    expect(at.get("Hub")!.x - 5 - 4 - measure("Hub")).toBeGreaterThanOrEqual(0);
  });

  it("keeps a name on the top and bottom edges, whatever the text size", () => {
    // Two nodes one above the other: each sits on an edge, and at 14px a
    // line of text is 17.5px, taller than a dot's 7px margin.
    const nodes: NetworkNode[] = ["Top", "Bottom"].map((id, i) => ({
      id,
      step: i,
      colorVar: "red",
      degree: 1,
      x: 0,
      y: i,
    }));
    const placed = placeNetwork(nodes, { x0: 0, y0: 0, x1: 0, y1: 1 }, 200, 120, {
      labelSize: 14,
      gap: 4,
      radius: 5,
      measure: (t) => t.length * 8,
    });
    expect(placed.map((p) => p.text)).toEqual(["Top", "Bottom"]);
    expect(placed[0]!.y).toBe(9);
    expect(placed[1]!.y).toBe(111);
  });
});

describe("network chart", () => {
  it("draws a dot per node in its group's colour, and a line per link", async () => {
    const warn = vi.spyOn(console, "warn");
    const { box } = stage();
    const chart = mountChart(box, NETWORK, networkRenderer);
    await settle();
    const nodes = drawn(box);
    expect(nodes).toHaveLength(6);
    expect(box.querySelectorAll(".chart__network-link")).toHaveLength(6);
    expect(nodes[0]!.fill).toBe("var(--color-chart-1)");
    expect(nodes[2]!.fill).toBe("var(--color-chart-2)");
    expect(nodes[5]!.fill).toBe("var(--color-chart-3)");
    for (const n of nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(600);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeLessThanOrEqual(240);
    }
    // A link with more reviews is wider.
    const widths = [...box.querySelectorAll<SVGElement>(".chart__network-link")].map((l) =>
      Number.parseFloat(l.style.strokeWidth),
    );
    expect(widths[0]).toBe(2.5);
    expect(widths[5]).toBe(1);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    chart.destroy();
  });

  it("lays out the same nodes in the same places every time", async () => {
    const first = stage();
    const a = mountChart(first.box, NETWORK, networkRenderer);
    await settle();
    const second = stage();
    const b = mountChart(
      second.box,
      { ...NETWORK, data: [...PEOPLE], links: [...WORKS_WITH] },
      networkRenderer,
    );
    await settle();
    expect(drawn(second.box)).toEqual(drawn(first.box));
    a.destroy();
    b.destroy();
  });

  it("takes a hidden group's nodes and links away, and moves nothing else", async () => {
    const { box } = stage();
    const chart = mountChart(box, NETWORK, networkRenderer);
    await settle();
    const at = (nodes: ReturnType<typeof drawn>) => nodes.map(({ x, y }) => ({ x, y }));
    const before = drawn(box);
    chart.update({ ...NETWORK, hidden: ["Docs"] });
    await settle();
    const after = drawn(box);
    // Meadow, the one on the Docs team, and her one link go; the rest stay put.
    expect(after).toHaveLength(5);
    expect(box.querySelectorAll(".chart__network-link")).toHaveLength(5);
    expect(at(after)).toEqual(at(before.slice(0, 5)));
    chart.destroy();
  });

  it("steps through the nodes in the table's order, picking out each one's neighbours", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, NETWORK, networkRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("Vinny. Team: Design, Links: 2");
    press("ArrowRight");
    press("ArrowRight");
    expect(live.textContent).toBe("Carmela. Team: Engineering, Links: 3");
    const near = [...box.querySelectorAll(".chart__network-node.chart__network-near")].map(
      (g) => g.querySelector(".chart__network-label")!.textContent || "?",
    );
    expect(near).toHaveLength(3);
    expect(box.querySelectorAll(".chart__network-link.chart__network-near")).toHaveLength(3);
    press("End");
    expect(live.textContent).toBe("Meadow. Team: Docs, Links: 1");
    chart.destroy();
  });
});
