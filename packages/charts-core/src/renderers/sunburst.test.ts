// @vitest-environment jsdom
/**
 * The sunburst, in jsdom: an arc per node in its top-level branch's colour,
 * its sweep its value and its ring its level, names where they fit, and the
 * keyboard's steps through every node.
 *
 * jsdom lays nothing out, but the layout runs on the plot's size, so each
 * arc's place is read off the node d3 bound to it. What the pointer reads
 * needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { SunburstArcs } from "../custom/sunburst.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { boundDatum } from "./mark-state.js";
import { sunburstRenderer, type SunburstChartSpec } from "./sunburst.js";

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

const SUNBURST: SunburstChartSpec = {
  kind: "sunburst",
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

const S = SunburstArcs.selectors;
const TAU = Math.PI * 2;

interface Laid {
  x0: number;
  x1: number;
  depth: number;
  data: { mark: { key: string } };
}

/** Each node's arc: its name, branch, fill, sweep and ring. */
const arcs = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.arc}`)].map((path) => {
    const node = path.parentElement!;
    const d = boundDatum(node) as Laid;
    return {
      key: d.data.mark.key,
      branch: node.getAttribute("unovis-series-key"),
      fill: path.getAttribute("fill"),
      path: path.getAttribute("d") ?? "",
      sweep: d.x1 - d.x0,
      x0: d.x0,
      x1: d.x1,
      depth: d.depth,
    };
  });
const byKey = (el: HTMLElement) => new Map(arcs(el).map((a) => [a.key, a]));
const texts = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.label}`)].map((t) => t.textContent);

describe("sunburst chart", () => {
  it("draws an arc per node, a ring per level, each in its branch's colour", async () => {
    const { box } = stage();
    const chart = mountChart(box, SUNBURST, sunburstRenderer);
    await settle();
    const drawn = byKey(box);
    expect([...drawn.keys()]).toEqual([
      "Engineering",
      "Platform",
      "Product",
      "Sales",
      "Field",
      "Inside",
      "Marketing",
    ]);
    for (const a of drawn.values()) expect(a.path).toMatch(/^M/);
    expect(["Engineering", "Sales", "Marketing"].map((k) => drawn.get(k)!.depth)).toEqual([
      1, 1, 1,
    ]);
    expect(drawn.get("Platform")!.depth).toBe(2);
    const fillOf = (branch: string) =>
      new Set([...drawn.values()].filter((a) => a.branch === branch).map((a) => a.fill));
    expect(fillOf("key:Engineering")).toEqual(new Set(["var(--color-chart-1)"]));
    expect(fillOf("key:Sales")).toEqual(new Set(["var(--color-chart-2)"]));
    expect(fillOf("key:Marketing")).toEqual(new Set(["var(--color-chart-3)"]));
    chart.destroy();
  });

  it("sweeps each arc by its value, its children inside its own sweep", async () => {
    const { box } = stage();
    const chart = mountChart(box, SUNBURST, sunburstRenderer);
    await settle();
    const drawn = byKey(box);
    // The branches go once round: 70, 40 and 10 of 120.
    expect(drawn.get("Engineering")!.sweep / TAU).toBeCloseTo(70 / 120);
    expect(drawn.get("Marketing")!.sweep / TAU).toBeCloseTo(10 / 120);
    const engineering = drawn.get("Engineering")!;
    for (const team of ["Platform", "Product"]) {
      const a = drawn.get(team)!;
      expect(a.x0).toBeGreaterThanOrEqual(engineering.x0 - 1e-9);
      expect(a.x1).toBeLessThanOrEqual(engineering.x1 + 1e-9);
    }
    expect(drawn.get("Platform")!.sweep / drawn.get("Product")!.sweep).toBeCloseTo(40 / 30);
    chart.destroy();
  });

  it("takes a lone root as the whole, its children as the innermost ring", async () => {
    const { box } = stage();
    const data = [{ team: "Company" }, ...BUDGET.map((r) => ({ parent: "Company", ...r }))];
    const chart = mountChart(box, { ...SUNBURST, data }, sunburstRenderer);
    await settle();
    const drawn = byKey(box);
    expect(drawn.has("Company")).toBe(false);
    expect(drawn.get("Engineering")!.depth).toBe(1);
    expect(new Set(arcs(box).map((a) => a.fill)).size).toBe(3);
    chart.destroy();
  });

  it("leaves empty the sweep a parent holds beyond its children", async () => {
    const { box } = stage();
    const data = [
      { team: "Half", spend: 200 },
      { team: "A", parent: "Half", spend: 50 },
      { team: "B", parent: "Half", spend: 50 },
      { team: "Rest", spend: 200 },
    ];
    const chart = mountChart(box, { ...SUNBURST, data }, sunburstRenderer);
    await settle();
    const drawn = byKey(box);
    expect(drawn.get("Half")!.sweep / TAU).toBeCloseTo(0.5);
    expect((drawn.get("A")!.sweep + drawn.get("B")!.sweep) / TAU).toBeCloseTo(0.25);
    chart.destroy();
  });

  it("writes a name where it fits, turned to read upright, and none where it doesn't", async () => {
    const { box } = stage();
    const chart = mountChart(box, SUNBURST, sunburstRenderer);
    await settle();
    const names = texts(box);
    expect(names).toContain("Engineering");
    expect(names).toContain("Platform");
    for (const t of box.querySelectorAll(`.${S.label}`)) {
      const turn = Number(/rotate\((-?[\d.]+)\)/.exec(t.getAttribute("transform") ?? "")![1]);
      expect(turn).toBeGreaterThan(-90.01);
      expect(turn).toBeLessThan(90.01);
    }
    chart.update({ ...SUNBURST, labels: false });
    await settle();
    expect(box.querySelectorAll(`.${S.label}`)).toHaveLength(0);
    // A plot too small for any name.
    const { box: small } = stage(60);
    const tiny = mountChart(small, { ...SUNBURST, height: 40 }, sunburstRenderer);
    await settle();
    expect(small.querySelectorAll(`.${S.label}`)).toHaveLength(0);
    tiny.destroy();
    chart.destroy();
  });

  it("steps through every node in table order, a parent picking out its arcs", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, SUNBURST, sunburstRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("Engineering. Spend: 70, Share of total: 58.3%");
    const active = () =>
      [...box.querySelectorAll(`.${S.node}.chart__mark--active`)].map(
        (g) => (boundDatum(g) as Laid).data.mark.key,
      );
    expect(active()).toEqual(["Engineering", "Platform", "Product"]);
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
    const chart = mountChart(box, { ...SUNBURST, hidden: ["Sales"] }, sunburstRenderer);
    await settle();
    const drawn = byKey(box);
    expect([...drawn.values()].map((a) => a.branch)).not.toContain("key:Sales");
    // The rest go once round, and keep their colours.
    expect(drawn.get("Engineering")!.sweep / TAU).toBeCloseTo(70 / 80);
    expect(new Set(arcs(box).map((a) => a.fill))).toEqual(
      new Set(["var(--color-chart-1)", "var(--color-chart-3)"]),
    );
    press("End");
    expect(live.textContent).toBe("Marketing. Spend: 10, Share of total: 12.5%");
    chart.destroy();
  });

  it("sets back every branch but the legend's", async () => {
    const { box, hover } = stage();
    const chart = mountChart(box, SUNBURST, sunburstRenderer);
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
