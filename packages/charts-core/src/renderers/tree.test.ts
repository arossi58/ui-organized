// @vitest-environment jsdom
/**
 * The tree chart, in jsdom: where the layout puts each node and its name,
 * how names that don't fit are cut or left out, the same layout every time,
 * and the keyboard's steps through the nodes.
 *
 * jsdom lays nothing out, but the plot's width is set and names are measured
 * by Unovis' canvas stand-in, so the layout runs as it would. Which node the
 * pointer reads needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { layoutTree, fitText, type TreeItem } from "../custom/tree.js";
import { hierarchyOf } from "../hierarchy.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { treeRenderer, type TreeChartSpec } from "./tree.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** A design system's parts: three sections, two with parts of their own. */
const PARTS = [
  { part: "UI Organized" },
  { part: "Foundations", parent: "UI Organized" },
  { part: "Color", parent: "Foundations", pages: 4 },
  { part: "Type", parent: "Foundations", pages: 3 },
  { part: "Components", parent: "UI Organized" },
  { part: "Button", parent: "Components", pages: 2 },
  { part: "Dialog", parent: "Components", pages: 3 },
  { part: "Charts", parent: "UI Organized", pages: 6 },
];

const TREE: TreeChartSpec = {
  kind: "tree",
  data: PARTS,
  index: "part",
  value: "pages",
  valueLabel: "Pages",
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

/** Each node's name as drawn, and where. */
const drawn = (el: HTMLElement) =>
  [...el.querySelectorAll(".chart__tree-node")].map((g) => {
    const [, x, y] = /translate\((-?[\d.]+),\s*(-?[\d.]+)\)/.exec(g.getAttribute("transform")!)!;
    const label = g.querySelector(".chart__tree-label")!;
    return {
      text: label.textContent,
      anchor: label.getAttribute("text-anchor"),
      x: Number(x),
      y: Number(y),
    };
  });

/** The hierarchy's nodes as the layout takes them. */
function itemsOf(data: readonly Record<string, unknown>[], index: string) {
  const h = hierarchyOf(data, { index });
  const items = h.nodes.map(
    (n, step): TreeItem => ({ name: n.name, step, depth: n.depth, parent: null, children: [] }),
  );
  const byName = new Map(items.map((i) => [i.name, i]));
  for (const item of items) {
    const parent = h.byName.get(item.name)!.parent;
    if (parent) {
      item.parent = byName.get(parent.name)!;
      item.parent.children.push(item);
    }
  }
  return items;
}

/** Ten pixels a character: easy sums. */
const measure = (text: string) => text.length * 10;
const OPTIONS = { labelSize: 10, gap: 8, spacing: 16, radius: 4, measure } as const;

describe("tree layout", () => {
  it("puts each level in a column, parents' names to their left and leaves' to their right", () => {
    const { placed } = layoutTree(itemsOf(PARTS, "part"), 600, 240, {
      ...OPTIONS,
      orientation: "horizontal",
    });
    const at = new Map(placed.map((p) => [p.item.name, p]));
    expect(at.get("Foundations")!.x).toBe(at.get("Components")!.x);
    expect(at.get("Color")!.x).toBeGreaterThan(at.get("Foundations")!.x);
    expect(at.get("Foundations")!.side).toBe("left");
    expect(at.get("Color")!.side).toBe("right");
    // A leaf one level down takes its name to the right too.
    expect(at.get("Charts")!.side).toBe("right");
    // Everything inside the plot, names included.
    for (const p of placed) {
      expect(p.hit.x0).toBeGreaterThanOrEqual(0);
      expect(p.hit.x1).toBeLessThanOrEqual(600);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(240);
    }
    // Every name fits whole.
    expect(placed.map((p) => p.text)).toEqual(placed.map((p) => p.item.name));
  });

  it("cuts every name to one width when the plot is too narrow for them, and leaves them out below a few characters", () => {
    const items = itemsOf(PARTS, "part");
    const narrow = layoutTree(items, 280, 240, { ...OPTIONS, orientation: "horizontal" });
    const cut = narrow.placed.filter((p) => p.text.endsWith("…"));
    expect(cut.length).toBeGreaterThan(0);
    // The longest names are cut, and short ones kept.
    expect(narrow.placed.find((p) => p.item.name === "UI Organized")!.text).toMatch(/…$/);
    expect(narrow.placed.find((p) => p.item.name === "Type")!.text).toBe("Type");
    for (const p of narrow.placed) expect(p.hit.x1).toBeLessThanOrEqual(280);
    const tiny = layoutTree(items, 90, 240, { ...OPTIONS, orientation: "horizontal" });
    expect(tiny.placed.every((p) => p.text === "")).toBe(true);
  });

  it("gives a leaf's name and a parent's on the same row room side by side", () => {
    // In a short plot, Root's leaf and Branch's first child are less than a
    // line apart, between the same two columns: one's name to the right of
    // its dot, the other's to the left.
    const items = itemsOf(
      [
        { n: "Root" },
        { n: "Leafname", parent: "Root" },
        { n: "Branch", parent: "Root" },
        { n: "Parentname", parent: "Branch" },
        { n: "a", parent: "Parentname" },
        { n: "b", parent: "Parentname" },
        { n: "c", parent: "Parentname" },
        { n: "Other", parent: "Branch" },
      ],
      "n",
    );
    const { placed } = layoutTree(items, 500, 60, { ...OPTIONS, orientation: "horizontal" });
    const at = new Map(placed.map((p) => [p.item.name, p]));
    const leaf = at.get("Leafname")!;
    const parent = at.get("Parentname")!;
    expect(Math.abs(leaf.y - parent.y)).toBeLessThan(12.5);
    expect(leaf.text).toBe("Leafname");
    expect(parent.text).toBe("Parentname");
    expect(leaf.hit.x1).toBeLessThanOrEqual(parent.hit.x0);
  });

  it("leaves out a name that would overlap the one above it", () => {
    const items = itemsOf(PARTS, "part");
    const flat = layoutTree(items, 600, 30, { ...OPTIONS, orientation: "horizontal" });
    const leaves = flat.placed.filter((p) => p.item.depth === 2);
    expect(leaves.some((p) => p.text === "")).toBe(true);
    expect(leaves.some((p) => p.text !== "")).toBe(true);
  });

  it("draws an org chart top down, each box wide enough for its name", () => {
    const { placed, links } = layoutTree(itemsOf(PARTS, "part"), 600, 240, {
      ...OPTIONS,
      orientation: "vertical",
    });
    const at = new Map(placed.map((p) => [p.item.name, p]));
    expect(at.get("Foundations")!.y).toBe(at.get("Charts")!.y);
    expect(at.get("Color")!.y).toBeGreaterThan(at.get("Foundations")!.y);
    expect(at.get("Foundations")!.width).toBe(measure("Foundations") + 16);
    // No two boxes on a level overlap.
    const level = placed.filter((p) => p.item.depth === 2).sort((a, b) => a.x - b.x);
    for (let i = 1; i < level.length; i++) {
      expect(level[i]!.hit.x0).toBeGreaterThanOrEqual(level[i - 1]!.hit.x1);
    }
    // Elbows: down from the parent, across, down to the child.
    expect(links.find((l) => l.key === "Color")!.d).toMatch(
      /^M[\d.]+,[\d.]+V[\d.]+H[\d.]+V[\d.]+$/,
    );
  });

  it("places every node, nameless, before the plot has a width", () => {
    for (const orientation of ["horizontal", "vertical"] as const) {
      const { placed, links } = layoutTree(itemsOf(PARTS, "part"), 0, 240, {
        ...OPTIONS,
        orientation,
      });
      expect(placed).toHaveLength(8);
      expect(links).toHaveLength(7);
      expect(placed.every((p) => p.text === "" && p.x === 0 && Number.isFinite(p.y))).toBe(true);
    }
  });

  it("cuts a name to the room it has, with an ellipsis", () => {
    expect(fitText("Components", 100, measure)).toBe("Components");
    expect(fitText("Components", 60, measure)).toBe("Compo…");
    expect(fitText("Components", 5, measure)).toBe("");
  });
});

describe("tree chart", () => {
  it("draws a node per row and a link per child", async () => {
    const { box } = stage();
    const chart = mountChart(box, TREE, treeRenderer);
    await settle();
    expect(box.querySelectorAll(".chart__tree-node")).toHaveLength(8);
    expect(box.querySelectorAll(".chart__tree-dot")).toHaveLength(8);
    expect(box.querySelectorAll(".chart__tree-link")).toHaveLength(7);
    const names = drawn(box);
    expect(names.map((n) => n.text)).toEqual(PARTS.map((p) => p.part));
    expect(names.find((n) => n.text === "Foundations")!.anchor).toBe("end");
    expect(names.find((n) => n.text === "Color")!.anchor).toBe("start");
    chart.destroy();
  });

  it("lays out the same nodes in the same places every time", async () => {
    const first = stage();
    const a = mountChart(first.box, TREE, treeRenderer);
    await settle();
    const second = stage();
    const b = mountChart(second.box, { ...TREE, data: [...PARTS] }, treeRenderer);
    await settle();
    expect(drawn(second.box)).toEqual(drawn(first.box));
    a.destroy();
    b.destroy();
  });

  it("draws an org chart's nodes as boxes", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...TREE, orientation: "vertical" }, treeRenderer);
    await settle();
    expect(box.querySelectorAll(".chart__tree-box")).toHaveLength(8);
    expect(box.querySelectorAll(".chart__tree-dot")).toHaveLength(0);
    expect(drawn(box).every((n) => n.anchor === "middle")).toBe(true);
    chart.destroy();
  });

  it("steps through the nodes depth first, picking each out with the path to it", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, TREE, treeRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("UI Organized. Level: 1, Pages: 18");
    press("ArrowRight");
    press("ArrowRight");
    expect(live.textContent).toBe("Color. Parent: Foundations, Level: 3, Pages: 4");
    const active = box.querySelector(".chart__mark--active .chart__tree-label");
    expect(active?.textContent).toBe("Color");
    const path = [...box.querySelectorAll(".chart__tree-node.chart__tree-path")].map(
      (g) => g.querySelector(".chart__tree-label")!.textContent,
    );
    expect(path).toEqual(["UI Organized", "Foundations"]);
    expect(box.querySelectorAll(".chart__tree-link.chart__tree-path")).toHaveLength(2);
    press("End");
    expect(live.textContent).toBe("Charts. Parent: UI Organized, Level: 2, Pages: 6");
    chart.destroy();
  });
});
