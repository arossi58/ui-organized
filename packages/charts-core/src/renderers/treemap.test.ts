// @vitest-environment jsdom
/**
 * The treemap, in jsdom: a tile per leaf in its top-level branch's colour,
 * laid out by value with a gap between, names where they fit, parents' strips
 * with `nested`, and the keyboard's steps through every node.
 *
 * jsdom lays nothing out, but the layout runs on the plot's size, so each
 * tile's place is read off its attributes. What the pointer reads needs real
 * layout, so the browser tests cover it (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { TreemapTiles } from "../custom/treemap.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { treemapRenderer, type TreemapChartSpec } from "./treemap.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** A year's spend: two departments with teams, and one with none. */
const BUDGET = [
  { team: "Engineering" },
  { team: "Platform", parent: "Engineering", spend: 40 },
  { team: "Product", parent: "Engineering", spend: 30 },
  { team: "Sales" },
  { team: "Field", parent: "Sales", spend: 25 },
  { team: "Inside", parent: "Sales", spend: 15 },
  { team: "Marketing", spend: 10 },
];

const TREEMAP: TreemapChartSpec = {
  kind: "treemap",
  data: BUDGET,
  index: "team",
  value: "spend",
  valueLabel: "Spend",
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it: a legend, and a plot box `width` px wide. */
function stage(width = 480) {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  for (const key of ["Engineering", "Sales", "Marketing"]) {
    const button = legend.appendChild(document.createElement("button"));
    button.className = "chart__legend-item";
    button.dataset.series = key;
  }
  const root = figure.appendChild(document.createElement("div"));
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
  const hover = (key: string | null) =>
    (key === null ? root : figure.querySelector(`[data-series="${key}"]`)!).dispatchEvent(
      new Event("pointerover", { bubbles: true }),
    );
  return { box, live, press, hover };
}

const S = TreemapTiles.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
/** Each leaf's tile, by the name its group carries. */
const tiles = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.tile}`)].map((r) => ({
    fill: r.getAttribute("fill"),
    branch: r.parentElement!.getAttribute("unovis-series-key"),
    x: num(r, "x"),
    y: num(r, "y"),
    width: num(r, "width"),
    height: num(r, "height"),
  }));
const area = (t: { width: number; height: number }) => t.width * t.height;
const texts = (el: HTMLElement, selector: string) =>
  [...el.querySelectorAll(selector)].map((t) => t.textContent);

describe("treemap chart", () => {
  it("fills a tile per leaf in its branch's colour, none for a parent", async () => {
    const { box } = stage();
    const chart = mountChart(box, TREEMAP, treemapRenderer);
    await settle();
    const drawn = tiles(box);
    expect(drawn).toHaveLength(5);
    const count = (branch: string) => drawn.filter((t) => t.branch === branch).length;
    expect([count("key:Engineering"), count("key:Sales"), count("key:Marketing")]).toEqual([
      2, 2, 1,
    ]);
    const fillOf = (branch: string) =>
      new Set(drawn.filter((t) => t.branch === branch).map((t) => t.fill));
    expect(fillOf("key:Engineering")).toEqual(new Set(["var(--color-chart-1)"]));
    expect(fillOf("key:Sales")).toEqual(new Set(["var(--color-chart-2)"]));
    expect(fillOf("key:Marketing")).toEqual(new Set(["var(--color-chart-3)"]));
    // Parents are outlines nothing paints.
    expect(box.querySelectorAll(`.${S.area}`)).toHaveLength(2);
    chart.destroy();
  });

  it("gives each tile an area in proportion to its value, apart from every other", async () => {
    const { box } = stage();
    const chart = mountChart(box, TREEMAP, treemapRenderer);
    await settle();
    const drawn = tiles(box);
    for (const t of drawn) {
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.y).toBeGreaterThanOrEqual(0);
      expect(t.x + t.width).toBeLessThanOrEqual(480);
      expect(t.y + t.height).toBeLessThanOrEqual(240);
    }
    // The biggest leaf (Platform, 40) against the smallest (Marketing, 10):
    // rounding to whole pixels and the gaps keep it near 4, not on it.
    const sizes = drawn.map(area).sort((a, b) => b - a);
    expect(sizes[0]! / sizes.at(-1)!).toBeGreaterThan(3.2);
    expect(sizes[0]! / sizes.at(-1)!).toBeLessThan(4.8);
    // No two tiles touch: the gap between them is the surface.
    for (const a of drawn) {
      for (const b of drawn) {
        if (a === b) continue;
        const apart =
          a.x + a.width <= b.x - 2 ||
          b.x + b.width <= a.x - 2 ||
          a.y + a.height <= b.y - 2 ||
          b.y + b.height <= a.y - 2;
        expect(apart, JSON.stringify({ a, b })).toBe(true);
      }
    }
    chart.destroy();
  });

  it("takes a lone root as the whole, its children as the branches", async () => {
    const { box } = stage();
    const data = [{ team: "Company" }, ...BUDGET.map((r) => ({ parent: "Company", ...r }))];
    const chart = mountChart(box, { ...TREEMAP, data }, treemapRenderer);
    await settle();
    expect(new Set(tiles(box).map((t) => t.fill)).size).toBe(3);
    chart.destroy();
  });

  it("leaves empty what a parent holds beyond its children", async () => {
    const { box } = stage();
    const data = [
      { team: "All", spend: 200 },
      { team: "A", parent: "All", spend: 50 },
      { team: "B", parent: "All", spend: 50 },
    ];
    const chart = mountChart(box, { ...TREEMAP, data }, treemapRenderer);
    await settle();
    const filled = tiles(box).reduce((sum, t) => sum + area(t), 0);
    expect(filled / (480 * 240)).toBeLessThan(0.55);
    chart.destroy();
  });

  it("writes a tile's name and value where they fit, and leaves them out where they don't", async () => {
    const { box } = stage();
    const chart = mountChart(box, TREEMAP, treemapRenderer);
    await settle();
    expect(texts(box, `.${S.label}`).sort()).toEqual(
      ["Field", "Inside", "Marketing", "Platform", "Product"].sort(),
    );
    expect(texts(box, `.${S.detail}`).sort()).toEqual(["10", "15", "25", "30", "40"]);
    chart.update({ ...TREEMAP, labels: false });
    await settle();
    expect(box.querySelectorAll(`.${S.label}, .${S.detail}`)).toHaveLength(0);
    // A plot too small for any name.
    const { box: small } = stage(60);
    const tiny = mountChart(small, { ...TREEMAP, height: 40 }, treemapRenderer);
    await settle();
    expect(small.querySelectorAll(`.${S.label}`)).toHaveLength(0);
    tiny.destroy();
    chart.destroy();
  });

  it("gives each parent a strip with its name when nested", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...TREEMAP, nested: true }, treemapRenderer);
    await settle();
    expect(texts(box, `.${S.headerLabel}`)).toEqual(["Engineering", "Sales"]);
    const headers = [...box.querySelectorAll(`.${S.header}`)];
    expect(headers).toHaveLength(2);
    // Each strip sits above its children's tiles.
    const sales = headers[1]!;
    const salesTiles = tiles(box).filter((t) => t.branch === "key:Sales");
    for (const t of salesTiles)
      expect(t.y).toBeGreaterThanOrEqual(num(sales, "y") + num(sales, "height"));
    chart.destroy();
  });

  it("steps through every node in table order, a parent picking out its tiles", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, TREEMAP, treemapRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("Engineering. Spend: 70, Share of total: 58.3%");
    const active = () =>
      [...box.querySelectorAll(`.${S.node}.chart__mark--active`)].map(
        (g) => g.querySelector("text")?.textContent ?? g.getAttribute("unovis-series-key"),
      );
    expect(active()).toHaveLength(3);
    press("ArrowRight");
    expect(live.textContent).toBe(
      "Engineering / Platform. Spend: 40, Share of parent: 57.1%, Share of total: 33.3%",
    );
    expect(active()).toEqual(["Platform"]);
    press("End");
    expect(live.textContent).toBe("Marketing. Spend: 10, Share of total: 8.3%");
    chart.destroy();
  });

  it("leaves a hidden branch out, and gives shares of what is left", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...TREEMAP, hidden: ["Sales"] }, treemapRenderer);
    await settle();
    expect(tiles(box).map((t) => t.branch)).not.toContain("key:Sales");
    // Colours stay with their branches.
    expect(new Set(tiles(box).map((t) => t.fill))).toEqual(
      new Set(["var(--color-chart-1)", "var(--color-chart-3)"]),
    );
    press("End");
    expect(live.textContent).toBe("Marketing. Spend: 10, Share of total: 12.5%");
    chart.destroy();
  });

  it("sets back every branch but the legend's", async () => {
    const { box, hover } = stage();
    const chart = mountChart(box, TREEMAP, treemapRenderer);
    await settle();
    const muted = () =>
      new Set(
        [...box.querySelectorAll(`.${S.node}.chart__mark--muted`)].map((g) =>
          g.getAttribute("unovis-series-key"),
        ),
      );
    hover("Sales");
    expect(muted()).toEqual(new Set(["key:Engineering", "key:Marketing"]));
    hover(null);
    expect(muted()).toEqual(new Set());
    chart.destroy();
  });
});
